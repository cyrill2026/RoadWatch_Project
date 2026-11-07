"""RoadWatch admin authentication extension for an EXISTING FastAPI app.

Install with: from roadwatch_admin_auth import install_admin_auth; install_admin_auth(app)
Requires: pip install argon2-cffi
Set ROADWATCH_ADMIN_PASSWORD before first backend startup.

NOTE: Mobile GET/POST detections remain unchanged for backwards compatibility;
secure mobile authentication separately before exposing your API publicly.
"""
import hashlib
import hmac
import os
import secrets
import sqlite3
import threading
import time
from pathlib import Path

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError
from fastapi import FastAPI, HTTPException, Request, Response
from pydantic import BaseModel, Field
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

COOKIE_NAME = "rw_admin_session"
DB_PATH = Path(os.getenv("ROADWATCH_AUTH_DB", "roadwatch_admin_auth.sqlite3"))
COOKIE_SECURE = os.getenv("ROADWATCH_COOKIE_SECURE", "0") == "1"
ALLOWED_ORIGINS = set(os.getenv("ROADWATCH_WEB_ORIGINS", "http://127.0.0.1:5500,http://localhost:5500").split(","))
LOCK = threading.RLock()
HASHER = PasswordHasher()
SESSION_LIFETIME = 8 * 60 * 60
LOGIN_FAILURES = {}  # process-local throttling; replace with Redis for multi-worker deployment


def connect():
    con = sqlite3.connect(str(DB_PATH), timeout=10)
    con.execute("CREATE TABLE IF NOT EXISTS admins (username TEXT PRIMARY KEY, password_hash TEXT NOT NULL)")
    con.execute("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, username TEXT NOT NULL, expires INTEGER NOT NULL)")
    con.commit()
    return con


def initialize_admin():
    with LOCK, connect() as con:
        count = con.execute("SELECT count(*) FROM admins").fetchone()[0]
        if count:
            return
        username = os.getenv("ROADWATCH_ADMIN_USERNAME", "admin").strip()
        password = os.getenv("ROADWATCH_ADMIN_PASSWORD", "")
        if not username or len(password) < 12:
            raise RuntimeError("Set ROADWATCH_ADMIN_PASSWORD to a unique password of 12+ characters before starting the server.")
        con.execute("INSERT INTO admins VALUES (?, ?)", (username, HASHER.hash(password)))
        con.commit()


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def authenticate_cookie(request):
    token = request.cookies.get(COOKIE_NAME, "")
    if not token:
        return None
    with LOCK, connect() as con:
        row = con.execute("SELECT username, expires FROM sessions WHERE token_hash=?", (digest(token),)).fetchone()
    return row[0] if row and row[1] > time.time() else None


def check_origin(request):
    origin = request.headers.get("origin", "")
    # Browser requests with Origin must match the configured web frontend.
    if origin and origin not in ALLOWED_ORIGINS:
        raise HTTPException(403, "Untrusted request origin")


class LoginBody(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=500)


class PasswordBody(BaseModel):
    current_password: str
    new_password: str = Field(min_length=12, max_length=500)


class Guard(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        # Protect destructive dashboard actions, no change to mobile POST /detections.
        path = request.url.path
        protected = ((request.method in ("DELETE", "PATCH", "PUT") and path.startswith("/detections/"))
                     or path.startswith("/reports/"))
        if protected:
            if not authenticate_cookie(request):
                return JSONResponse({"detail": "Administrator sign-in required"}, status_code=401)
            if request.method not in ("GET", "HEAD"):
                try:
                    check_origin(request)
                except HTTPException:
                    return JSONResponse({"detail": "Untrusted origin"}, status_code=403)
        return await call_next(request)


def install_admin_auth(app: FastAPI):
    """Call once after creating the FastAPI app, before serving requests."""
    initialize_admin()
    app.add_middleware(Guard)

    @app.post("/auth/login")
    async def login(body: LoginBody, request: Request, response: Response):
        check_origin(request)
        client_id = request.client.host if request.client else "unknown"
        now = time.monotonic()
        with LOCK:
            failures = [t for t in LOGIN_FAILURES.get(client_id, []) if now - t < 900]
            LOGIN_FAILURES[client_id] = failures
            if len(failures) >= 8:
                raise HTTPException(429, "Too many login attempts. Try again later.")
        with LOCK, connect() as con:
            row = con.execute("SELECT password_hash FROM admins WHERE username=?", (body.username,)).fetchone()
        # Verify against a dummy hash even when username is unknown.
        dummy = '$argon2id$v=19$m=65536,t=3,p=4$8TKu86VI/X/tUJR36OjO9Q$J/jgDhggIv1kvrJXQC8BwNgwnJ3rO73Su/Nh71YrdgA'
        try:
            valid = HASHER.verify(row[0] if row else dummy, body.password)
        except (VerifyMismatchError, VerificationError, ValueError):
            valid = False
        if not row or not valid:
            with LOCK:
                LOGIN_FAILURES.setdefault(client_id, []).append(now)
            raise HTTPException(401, "Invalid username or password")
        with LOCK:
            LOGIN_FAILURES.pop(client_id, None)
        token = secrets.token_urlsafe(32)
        with LOCK, connect() as con:
            con.execute("DELETE FROM sessions WHERE expires < ?", (int(time.time()),))
            con.execute("INSERT INTO sessions VALUES (?,?,?)", (digest(token), body.username, int(time.time()) + SESSION_LIFETIME))
            con.commit()
        response.set_cookie(COOKIE_NAME, token, httponly=True, secure=COOKIE_SECURE,
                            samesite="lax", path="/", max_age=SESSION_LIFETIME)
        return {"username": body.username, "role": "admin"}

    @app.get("/auth/me")
    async def me(request: Request):
        username = authenticate_cookie(request)
        if not username:
            raise HTTPException(401, "Sign in required")
        return {"username": username, "role": "admin"}

    @app.post("/auth/logout")
    async def logout(request: Request, response: Response):
        check_origin(request)
        token = request.cookies.get(COOKIE_NAME, "")
        if token:
            with LOCK, connect() as con:
                con.execute("DELETE FROM sessions WHERE token_hash=?", (digest(token),))
                con.commit()
        response.delete_cookie(COOKIE_NAME, path="/")
        return {"success": True}

    @app.post("/auth/change-password")
    async def change_password(body: PasswordBody, request: Request):
        check_origin(request)
        username = authenticate_cookie(request)
        if not username:
            raise HTTPException(401, "Sign in required")
        with LOCK, connect() as con:
            row = con.execute("SELECT password_hash FROM admins WHERE username=?", (username,)).fetchone()
            try:
                valid = row is not None and HASHER.verify(row[0], body.current_password)
            except (VerifyMismatchError, VerificationError):
                valid = False
            if not valid:
                raise HTTPException(401, "Current password incorrect")
            if hmac.compare_digest(body.current_password, body.new_password):
                raise HTTPException(400, "Choose a different password")
            con.execute("UPDATE admins SET password_hash=? WHERE username=?", (HASHER.hash(body.new_password), username))
            con.execute("DELETE FROM sessions WHERE username=? AND token_hash!=?", (username, digest(request.cookies.get(COOKIE_NAME, ""))))
            con.commit()
        return {"success": True}
