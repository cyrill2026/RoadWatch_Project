// RoadWatch browser auth: validation happens on FastAPI, never in JavaScript.
const RoadWatchAuth = {
  authenticated: false,
  async initialize() {
    const form = document.getElementById('rw-login-form');
    const gate = document.getElementById('login-gate');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = document.getElementById('rw-signin');
      const error = document.getElementById('rw-login-error');
      button.disabled = true; button.textContent = 'Signing in…'; error.hidden = true;
      try {
        const response = await fetch(`${RoadWatchAPI.baseURL}/auth/login`, {
          method: 'POST', credentials: 'include',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ username: form.elements.username.value.trim(), password: form.elements.password.value })
        });
        if (!response.ok) throw new Error(response.status === 401 ? 'Invalid username or password.' : 'Login service unavailable. Check FastAPI.');
        this.authenticated = true; gate.hidden = true; form.reset();
        // Start the dashboard only once after successful login.
        await startAuthenticatedDashboard();
      } catch (err) { error.textContent = err.message; error.hidden = false; }
      finally { button.disabled = false; button.innerHTML = 'Access monitoring center <span aria-hidden="true">↗</span>'; }
    });
    document.getElementById('rw-password-toggle').addEventListener('click', () => {
      const field = document.getElementById('rw-login-password');
      const visible = field.type === 'password';
      field.type = visible ? 'text' : 'password';
      document.getElementById('rw-password-toggle').textContent = visible ? 'Hide' : 'Show';
    });
    try {
      const response = await fetch(`${RoadWatchAPI.baseURL}/auth/me`, {credentials:'include'});
      if (response.ok) { this.authenticated = true; gate.hidden = true; return true; }
    } catch (_) { /* Show login; do not bypass the server. */ }
    gate.hidden = false; document.getElementById('rw-login-username').focus();
    return false;
  },
  expire() { if (!this.authenticated) return; this.authenticated = false; document.getElementById('login-gate').hidden = false; },
  attachAccountMenu() {
    const button = document.getElementById('rw-account-menu');
    if (!button) return;
    button.addEventListener('click', async () => {
      try { await fetch(`${RoadWatchAPI.baseURL}/auth/logout`, {method:'POST',credentials:'include'}); } catch (_) {}
      location.assign(location.pathname);
    });
  }
};
async function startAuthenticatedDashboard() {
  await loadComponent('navbar-container','components/navbar.html');
  initializeNavigation(); initializeRefreshButton(); RoadWatchAuth.attachAccountMenu();
  const page = 'home';
  history.replaceState(null, '', `${location.pathname}${location.search}#home`);
  setActiveNavigation(page); await loadPage(page);
}
