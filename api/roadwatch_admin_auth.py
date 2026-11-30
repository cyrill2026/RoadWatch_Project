"""RoadWatch authentication. Existing detections and mobile routes are unchanged.
Admin password hashes migrate from the legacy SQLite database without modification.
All new accounts, OTPs and sessions use the existing SQLAlchemy database engine.
"""
import hashlib, hmac, os, re, secrets, sqlite3, threading, time, smtplib, ssl
from pathlib import Path
from io import BytesIO
from base64 import b64encode
from PIL import Image, ImageDraw, ImageFont
from roadwatch_email import build_message
from contextlib import closing
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from dotenv import dotenv_values
from sqlalchemy import text, inspect
from sqlalchemy.exc import IntegrityError
from database import engine
from fastapi import FastAPI, HTTPException, Request, Response
from pydantic import BaseModel, Field
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

API_DIR = Path(__file__).resolve().parent
# The dedicated local email settings take precedence over stale values in .env.
for key, value in dotenv_values(API_DIR / 'roadwatch-auth.local.env').items():
    if key in {'ROADWATCH_SMTP_EMAIL','ROADWATCH_APPROVAL_EMAIL','ROADWATCH_SMTP_APP_PASSWORD'} and value is not None:
        os.environ[key] = value
COOKIE_NAME = 'rw_pg_verified_session'
COOKIE_SECURE = os.getenv('ROADWATCH_COOKIE_SECURE','0') == '1'
ALLOWED_ORIGINS = {s.strip() for s in os.getenv('ROADWATCH_WEB_ORIGINS', 'http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:8080,http://localhost:8080').split(',') if s.strip()}
HASHER = PasswordHasher()
LOCK = threading.RLock()
CAPTCHAS = {}
LIMITS = {}
SESSION_LIFETIME = 8 * 3600
DUMMY = '$argon2id$v=19$m=65536,t=3,p=4$8TKu86VI/X/tUJR36OjO9Q$J/jgDhggIv1kvrJXQC8BwNgwnJ3rO73Su/Nh71YrdgA'

def q(con, sql, **params): return con.execute(text(sql), params)
def digest(value): return hashlib.sha256(value.encode()).hexdigest()
def valid_hash(value, secret):
    try: return HASHER.verify(value, secret)
    except (VerificationError, ValueError): return False

def admin_email():
    return (os.getenv('ROADWATCH_APPROVAL_EMAIL') or os.getenv('ROADWATCH_SMTP_EMAIL') or '').strip().lower()

def legacy_admins():
    configured = os.getenv('ROADWATCH_AUTH_DB')
    p = Path(configured) if configured else Path('roadwatch_admin_auth.sqlite3')
    candidates = [p, API_DIR / p, API_DIR.parent / p]
    for candidate in dict.fromkeys(x.resolve() for x in candidates):
        if not candidate.is_file(): continue
        # Read-only: never modify the existing admin database or hashes.
        with closing(sqlite3.connect(candidate.as_uri()+'?mode=ro', uri=True)) as db:
            rows = db.execute('SELECT username,password_hash FROM admins').fetchall()
        if rows: return rows
    return []

def initialize_admin():
    with engine.begin() as con:
        q(con, '''CREATE TABLE IF NOT EXISTS rw_accounts (
          username VARCHAR(254) PRIMARY KEY, email VARCHAR(254) UNIQUE,
          full_name VARCHAR(100) NOT NULL, password_hash TEXT NOT NULL,
          role VARCHAR(10) NOT NULL CHECK (role IN ('admin','user')),
          created_at BIGINT NOT NULL)''')
        q(con, '''CREATE TABLE IF NOT EXISTS rw_auth_sessions (
          token_hash VARCHAR(64) PRIMARY KEY, username VARCHAR(254) NOT NULL REFERENCES rw_accounts(username), expires BIGINT NOT NULL)''')
        q(con, '''CREATE TABLE IF NOT EXISTS rw_auth_codes (
          request_id VARCHAR(80) PRIMARY KEY, purpose VARCHAR(12) NOT NULL,
          username VARCHAR(254) NOT NULL, email VARCHAR(254), full_name VARCHAR(100),
          password_hash TEXT, code_hash TEXT NOT NULL, expires BIGINT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0)''')
        now=int(time.time())
        if not q(con,"SELECT 1 FROM rw_accounts WHERE role='admin'").first():
            rows=legacy_admins()
            if not rows:
                existing_password=os.getenv('ROADWATCH_ADMIN_PASSWORD','')
                if existing_password:
                    rows=[(os.getenv('ROADWATCH_ADMIN_USERNAME','admin').strip(), HASHER.hash(existing_password))]
            for username, password_hash in rows:
                q(con,"INSERT INTO rw_accounts (username,full_name,password_hash,role,created_at) VALUES (:u,:n,:p,'admin',:t) ON CONFLICT(username) DO NOTHING",u=username,n=username,p=password_hash,t=now)
        # Preserve any registered users from the earlier patch, without changing their passwords.
        if inspect(con).has_table('rw_registered_users'):
            q(con,"""INSERT INTO rw_accounts (username,email,full_name,password_hash,role,created_at)
              SELECT email,email,full_name,password_hash,'user',:t FROM rw_registered_users WHERE 1=1 ON CONFLICT DO NOTHING""",t=now)
        admins=q(con,"SELECT username FROM rw_accounts WHERE role='admin'").scalars().all()
        target=os.getenv('ROADWATCH_ADMIN_USERNAME','').strip()
        if len(admins)==1: target=admins[0]
        if admin_email() and target in admins:
            if q(con,'SELECT 1 FROM rw_accounts WHERE email=:e AND username!=:u',e=admin_email(),u=target).first():
                raise RuntimeError('The administrator Gmail is already assigned to another account. Choose the original administrator Gmail in setup.')
            q(con,"UPDATE rw_accounts SET email=:e WHERE username=:u AND role='admin'",e=admin_email(),u=target)
        q(con,'DELETE FROM rw_auth_codes WHERE expires<=:t',t=now)
        q(con,'DELETE FROM rw_auth_sessions WHERE expires<=:t',t=now)
    if not admins: print('RoadWatch auth: original admin credentials not found. Restore legacy admin SQLite or set your EXISTING admin credentials; no default password was created.')
    elif not admin_email(): print('RoadWatch auth: administrator preserved. Gmail setup required before verified login.')
    else: print('RoadWatch auth: PostgreSQL accounts initialized. Existing administrator password unchanged.')

def check_origin(request):
    origin=request.headers.get('origin','')
    if origin and origin not in ALLOWED_ORIGINS: raise HTTPException(403,'Untrusted request origin')

def account_for_cookie(request):
    token=request.cookies.get(COOKIE_NAME,'')
    if not token: return None
    with engine.connect() as con:
        row=q(con,'SELECT a.username,a.role FROM rw_auth_sessions s JOIN rw_accounts a ON a.username=s.username WHERE s.token_hash=:h AND s.expires>:t',h=digest(token),t=int(time.time())).mappings().first()
    return dict(row) if row else None

def authenticate_cookie(request):
    account=account_for_cookie(request)
    return account['username'] if account else None

class Guard(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        path=request.url.path
        protected=((request.method in ('DELETE','PATCH','PUT') and path.startswith('/detections/')) or path.startswith('/reports/'))
        if protected:
            if not authenticate_cookie(request): return JSONResponse({'detail':'Administrator sign-in required'},status_code=401)
            if request.method not in ('GET','HEAD'):
                try: check_origin(request)
                except HTTPException: return JSONResponse({'detail':'Untrusted origin'},status_code=403)
        return await call_next(request)

def throttle(request, action, maximum, duration=900):
    key=(action,request.client.host if request.client else 'unknown'); now=time.monotonic()
    with LOCK:
        for k in list(LIMITS):
            LIMITS[k]=[t for t in LIMITS[k] if now-t<900]
            if not LIMITS[k]: del LIMITS[k]
        history=[t for t in LIMITS.get(key,[]) if now-t<duration]
        if len(history)>=maximum: raise HTTPException(429,'Too many attempts. Try again later.')
        LIMITS[key]=history+[now]

CAPTCHA_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
CAPTCHA_LENGTH = 6

def captcha_image(answer):
    # Raster image only: no answer text or vector glyph metadata is sent.
    rng = secrets.SystemRandom()
    w, h = 264, 78
    im = Image.new('RGB', (w, h), '#eaf3f1')
    draw = ImageDraw.Draw(im)
    for _ in range(480):
        x, y = rng.randrange(w), rng.randrange(h)
        draw.point((x, y), fill=rng.choice(['#a0b7b6','#c3d5d4','#728c92','#d4dfdc']))
    for _ in range(5):
        draw.line([(x, rng.randrange(5,h-5)) for x in range(0,w+1,44)], fill=rng.choice(['#8aa9aa','#b4c7c2','#9bb0bd']), width=rng.choice([1,2]))
    fonts = [Path(os.environ.get('WINDIR','C:/Windows')) / 'Fonts' / n for n in ('arialbd.ttf','calibrib.ttf','segoeuib.ttf')]
    for i, char in enumerate(answer):
        size = rng.randint(36,44)
        font = None
        for name in [str(p) for p in fonts if p.is_file()] + ['DejaVuSans-Bold.ttf']:
            try:
                font = ImageFont.truetype(name, size)
                break
            except OSError:
                continue
        if font is None:
            try:
                font = ImageFont.load_default(size=size)
            except TypeError:
                font = ImageFont.load_default()
        glyph = Image.new('RGBA',(64,64),(0,0,0,0))
        gd = ImageDraw.Draw(glyph)
        left, top, right, bottom = gd.textbbox((0,0), char, font=font)
        gd.text(((64-right+left)/2-left,(64-bottom+top)/2-top),char,font=font,fill=rng.choice(['#102e43','#193e51','#234b48','#233451']))
        if right-left < 15:
            bbox = glyph.getbbox()
            if bbox:
                glyph = glyph.crop(bbox).resize((27,38), Image.Resampling.BICUBIC)
        glyph = glyph.rotate(rng.randint(-18,18),resample=Image.Resampling.BICUBIC,expand=True)
        im.paste(glyph,(round(24+i*43+rng.randint(-2,2)-glyph.width/2),round(h/2+rng.randint(-5,5)-glyph.height/2)),glyph)
    draw = ImageDraw.Draw(im)
    for _ in range(3):
        points=[(x,rng.randrange(14,h-14)) for x in range(0,w+1,33)]
        draw.line(points,fill=rng.choice(['#477b80','#849b9f','#729197']),width=1)
    out=BytesIO(); im.save(out,format='PNG')
    return 'data:image/png;base64,'+b64encode(out.getvalue()).decode('ascii')

def validate_captcha(body):
    answer=body.captcha_answer.strip().upper()
    with LOCK: challenge=CAPTCHAS.pop(body.captcha_id,None)
    if not challenge or challenge[1]<=time.time() or not answer.isascii() or not hmac.compare_digest(challenge[0],answer):
        raise HTTPException(400,'Incorrect or expired CAPTCHA. Try the new challenge.')

def send_email(recipient, subject, content, **presentation):
    sender=os.getenv('ROADWATCH_SMTP_EMAIL','').strip()
    password=os.getenv('ROADWATCH_SMTP_APP_PASSWORD','').replace(' ','').strip()
    if not sender or not password or not recipient:
        raise HTTPException(503,'Gmail verification is not configured. Run the RoadWatch Gmail setup and restart FastAPI.')
    msg=build_message(sender, recipient, subject, content, **presentation)
    try:
        with smtplib.SMTP_SSL('smtp.gmail.com',465,timeout=15,context=ssl.create_default_context()) as smtp:
            smtp.login(sender,password); smtp.send_message(msg)
    except (OSError,smtplib.SMTPException): raise HTTPException(503,'Gmail delivery failed. Check the Gmail App Password and internet connection.') from None

class LoginBody(BaseModel):
    username: str=Field(min_length=1,max_length=254)
    password: str=Field(min_length=1,max_length=500)
    captcha_id: str=Field(min_length=20,max_length=80)
    captcha_answer: str=Field(min_length=1,max_length=8)
class RegistrationBody(BaseModel):
    full_name: str=Field(min_length=1,max_length=100)
    email: str=Field(min_length=3,max_length=254)
    password: str=Field(min_length=12,max_length=128)
    captcha_id: str=Field(min_length=20,max_length=80)
    captcha_answer: str=Field(min_length=1,max_length=8)
class VerificationBody(BaseModel):
    request_id: str=Field(min_length=20,max_length=80)
    code: str=Field(pattern=r'^[0-9]{6}$')
class PasswordBody(BaseModel):
    current_password: str
    new_password: str=Field(min_length=12,max_length=500)

def new_code(purpose, username, recipient, name=None, password_hash=None):
    code=f'{secrets.randbelow(1000000):06d}'; rid=secrets.token_urlsafe(32); now=int(time.time()); duration=900 if purpose=='register' else 300
    with engine.begin() as con:
        q(con,'DELETE FROM rw_auth_codes WHERE expires<=:t',t=now)
        q(con,'DELETE FROM rw_auth_codes WHERE purpose=:p AND username=:u',p=purpose,u=username)
        q(con,'INSERT INTO rw_auth_codes (request_id,purpose,username,email,full_name,password_hash,code_hash,expires) VALUES (:id,:p,:u,:e,:n,:h,:c,:t)',id=rid,p=purpose,u=username,e=username if purpose=='register' else recipient,n=name,h=password_hash,c=HASHER.hash(code),t=now+duration)
        if purpose=='register': send_email(recipient,'RoadWatch account approval request',f'Applicant: {name}\nEmail: {username}\nApproval code: {code}\nExpires in 15 minutes. Share only if you approve this request.', purpose='register', code=code, name=name, applicant_email=username)
        else: send_email(recipient,'RoadWatch sign-in verification',f'Your sign-in code: {code}\nExpires in 5 minutes. Do not share this code.', purpose='login', code=code)
    return {'request_id':rid,'expires_in':duration,'verification_required':True}

def install_admin_auth(app: FastAPI):
    initialize_admin(); app.add_middleware(Guard)
    @app.get('/auth/captcha')
    def captcha(request: Request,response: Response):
        check_origin(request); throttle(request,'captcha',100)
        answer=''.join(secrets.choice(CAPTCHA_ALPHABET) for _ in range(CAPTCHA_LENGTH)); cid=secrets.token_urlsafe(32)
        image=captcha_image(answer)
        with LOCK:
            for k in list(CAPTCHAS):
                if CAPTCHAS[k][1]<=time.time(): del CAPTCHAS[k]
            CAPTCHAS[cid]=(answer,time.time()+180)
        response.headers['Cache-Control']='no-store'
        return {'captcha_id':cid,'image':image}
    @app.post('/auth/register/request')
    def register(body: RegistrationBody,request: Request):
        check_origin(request); throttle(request,'registration',8); validate_captcha(body)
        email=body.email.strip().lower(); name=body.full_name.strip()
        if not name or not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',email): raise HTTPException(422,'Enter a valid name and email.')
        with engine.connect() as con:
            if email==admin_email() or q(con,'SELECT 1 FROM rw_accounts WHERE lower(username)=:e OR email=:e',e=email).first(): raise HTTPException(409,'Account already exists.')
        return new_code('register',email,admin_email(),name,HASHER.hash(body.password))
    @app.post('/auth/login')
    def login(body: LoginBody,request: Request):
        check_origin(request); throttle(request,'login',15); validate_captcha(body)
        username=body.username.strip()
        with engine.connect() as con:
            row=q(con,'SELECT * FROM rw_accounts WHERE username=:u OR email=:e ORDER BY CASE WHEN username=:u THEN 0 ELSE 1 END',u=username,e=username.lower()).mappings().first()
        if not valid_hash(row['password_hash'] if row else DUMMY,body.password) or not row: raise HTTPException(401,'Invalid username or password')
        return new_code('login',row['username'],row['email'])
    def verify(body,request,response,purpose):
        check_origin(request); throttle(request,'verify',40); failure=False; username=None; role=None; token=None
        try:
            with engine.begin() as con:
                row=q(con,'SELECT * FROM rw_auth_codes WHERE request_id=:id AND purpose=:p FOR UPDATE',id=body.request_id,p=purpose).mappings().first()
                if not row or row['expires']<=time.time() or row['attempts']>=5: raise HTTPException(400,'Invalid, expired or locked code. Request a new code.')
                if not valid_hash(row['code_hash'],body.code):
                    q(con,'UPDATE rw_auth_codes SET attempts=attempts+1 WHERE request_id=:id',id=body.request_id); failure=True
                else:
                    username=row['username']; now=int(time.time())
                    if purpose=='register':
                        q(con,"INSERT INTO rw_accounts (username,email,full_name,password_hash,role,created_at) VALUES (:u,:e,:n,:h,'user',:t)",u=username,e=row['email'],n=row['full_name'],h=row['password_hash'],t=now)
                    else:
                        role=q(con,'SELECT role FROM rw_accounts WHERE username=:u',u=username).scalar_one_or_none()
                        if not role: raise HTTPException(401,'Account unavailable')
                        token=secrets.token_urlsafe(32)
                        q(con,'DELETE FROM rw_auth_sessions WHERE expires<=:t',t=now)
                        q(con,'INSERT INTO rw_auth_sessions (token_hash,username,expires) VALUES (:h,:u,:t)',h=digest(token),u=username,t=now+SESSION_LIFETIME)
                    q(con,'DELETE FROM rw_auth_codes WHERE request_id=:id',id=body.request_id)
        except IntegrityError: raise HTTPException(409,'Account already exists.') from None
        if failure: raise HTTPException(400,'Incorrect verification code. Five failed attempts lock the request.')
        if token:
            response.set_cookie(COOKIE_NAME,token,httponly=True,secure=COOKIE_SECURE,samesite='lax',path='/',max_age=SESSION_LIFETIME)
            return {'username':username,'role':role}
        return {'success':True}
    @app.post('/auth/register/verify')
    def register_verify(body: VerificationBody,request: Request,response: Response): return verify(body,request,response,'register')
    @app.post('/auth/login/verify')
    def login_verify(body: VerificationBody,request: Request,response: Response): return verify(body,request,response,'login')
    @app.get('/auth/me')
    def me(request: Request):
        account=account_for_cookie(request)
        if not account: raise HTTPException(401,'Sign in required')
        return account
    @app.post('/auth/logout')
    def logout(request: Request,response: Response):
        check_origin(request); token=request.cookies.get(COOKIE_NAME,'')
        if token:
            with engine.begin() as con: q(con,'DELETE FROM rw_auth_sessions WHERE token_hash=:h',h=digest(token))
        response.delete_cookie(COOKIE_NAME,path='/'); return {'success':True}
    @app.post('/auth/change-password')
    def change_password(body: PasswordBody,request: Request):
        check_origin(request); username=authenticate_cookie(request)
        if not username: raise HTTPException(401,'Sign in required')
        with engine.begin() as con:
            row=q(con,'SELECT password_hash FROM rw_accounts WHERE username=:u FOR UPDATE',u=username).scalar_one_or_none()
            if not row or not valid_hash(row,body.current_password): raise HTTPException(401,'Current password incorrect')
            if hmac.compare_digest(body.current_password,body.new_password): raise HTTPException(400,'Choose a different password')
            q(con,'UPDATE rw_accounts SET password_hash=:h WHERE username=:u',h=HASHER.hash(body.new_password),u=username)
            q(con,'DELETE FROM rw_auth_sessions WHERE username=:u AND token_hash!=:h',u=username,h=digest(request.cookies.get(COOKIE_NAME,'')))
            q(con,"DELETE FROM rw_auth_codes WHERE purpose='login' AND username=:u",u=username)
        return {'success':True}
