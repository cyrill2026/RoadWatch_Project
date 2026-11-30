// RoadWatch browser auth: validation happens on FastAPI, never in JavaScript.
const RoadWatchAuth = {
  authenticated: false,
  mode: null,
  async initialize() {
    const form = document.getElementById('rw-login-form');
    const gate = document.getElementById('login-gate');
    const register = document.getElementById('rw-register-form');
    const verify = document.getElementById('rw-verify-form');
    const registrationCodeNote = document.getElementById('rw-registration-code-note');
    const message = document.getElementById('rw-auth-message');
    const toggle = document.getElementById('rw-auth-switch');
    const title = gate.querySelector('.rw-login-card h1');
    const originalTitle = title.innerHTML;
    const guest = document.getElementById('rw-enter-guest');
    let stage = 'login', pending = null, busy = false;
    const show = (text, error=false) => { message.textContent=text; message.dataset.error=String(error); message.hidden=!text; };
    async function api(path, data) {
      const response = await fetch(`${RoadWatchAPI.baseURL}${path}`, {
        method: data === undefined ? 'GET' : 'POST', credentials:'include', cache:'no-store',
        headers: {'Content-Type':'application/json'},
        signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(30000) : undefined,
        ...(data===undefined ? {} : {body:JSON.stringify(data)})
      });
      const result = await response.json().catch(()=>({}));
      if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : `Request failed (HTTP ${response.status}).`);
      return result;
    }
    async function loadCaptcha(target) {
      const box = target.querySelector('.rw-captcha-box');
      const label = box.querySelector('[data-challenge]');
      const button = target.querySelector('[type=submit]');
      const refresh = box.querySelector('[data-refresh]');
      const loadId = (Number(box.dataset.loadId)||0)+1; box.dataset.loadId=String(loadId);
      box.dataset.id=''; label.textContent='Loading…'; button.disabled=true; refresh.disabled=true;
      target.elements.captcha_answer.value='';
      try {
        const result = await api('/auth/captcha');
        if (box.dataset.loadId!==String(loadId)) return;
        if (!result.captcha_id || typeof result.image!=='string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(result.image)) throw new Error('Invalid challenge image');
        const image = document.createElement('img'); image.className='rw-captcha-image'; image.alt='Six-character verification image. Refresh for a different challenge.'; image.src=result.image;
        await image.decode();
        if (box.dataset.loadId!==String(loadId)) return;
        label.replaceChildren(image); box.dataset.id=result.captcha_id; button.disabled=false;
      } catch (e) { if(box.dataset.loadId===String(loadId)){ label.textContent='Unavailable — refresh'; show('CAPTCHA unavailable. Check FastAPI and refresh the challenge.',true); } }
      finally { if(box.dataset.loadId===String(loadId)) refresh.disabled=false; }
    }
    function view(next) {
      stage=next; form.hidden=next!=='login'; register.hidden=next!=='register'; verify.hidden=next!=='verify';
      registrationCodeNote.hidden=!(next==='verify' && pending?.type==='register');
      if(next==='login') title.innerHTML=originalTitle; else title.textContent=next==='register'?'Create account.':'Verify access.';
      toggle.textContent=next==='login'?'Create Account ↗':'Return to sign in ↗';
      if(next!=='verify') pending=null;
    }
    async function switchTo(next) { show(''); view(next); await loadCaptcha(next==='login'?form:register); }
    toggle.addEventListener('click',()=>{if(!busy) switchTo(stage==='login'?'register':'login');});
    for(const target of [form,register]) target.querySelector('[data-refresh]').addEventListener('click',()=>{if(!busy)loadCaptcha(target);});
    async function submit(target, handler) {
      if(busy)return;
      busy=true; toggle.disabled=true; guest.disabled=true;
      const button=target.querySelector('[type=submit]'); const previous=button.innerHTML;
      button.disabled=true; button.textContent='Please wait…'; show('');
      try {await handler();} catch(e){show(e.message||'Cannot reach FastAPI.',true);}
      finally {busy=false;toggle.disabled=false;guest.disabled=false;button.innerHTML=previous;button.disabled=target!==verify && !target.querySelector('.rw-captcha-box').dataset.id;}
    }
    function captchaData(target){return {captcha_id:target.querySelector('.rw-captcha-box').dataset.id,captcha_answer:target.elements.captcha_answer.value.trim()};}
    form.addEventListener('submit',event=>{
      event.preventDefault();submit(form,async()=>{
        try {
          const result=await api('/auth/login',{username:form.elements.username.value.trim(),password:form.elements.password.value,...captchaData(form)});
          if(!result.verification_required||!result.request_id)throw new Error('Backend must be updated to the email verification version.');
          pending={type:'login',id:result.request_id}; form.reset(); verify.reset(); view('verify');
          document.getElementById('rw-verify-instructions').textContent='Enter the code sent to your account email. It expires in 5 minutes.';
          verify.elements.code.focus();
        } catch(e){await loadCaptcha(form);throw e;}
      });
    });
    register.addEventListener('submit',event=>{
      event.preventDefault();submit(register,async()=>{
        if(register.elements.password.value!==register.elements.confirm.value)throw new Error('Passwords do not match.');
        try {
          const result=await api('/auth/register/request',{full_name:register.elements.full_name.value.trim(),email:register.elements.email.value.trim(),password:register.elements.password.value,...captchaData(register)});
          pending={type:'register',id:result.request_id}; register.reset(); verify.reset(); view('verify');
          document.getElementById('rw-verify-instructions').textContent='The code was sent to the administrator Gmail, not your email. Enter the code shared by the administrator after approval. It expires in 15 minutes.';
          verify.elements.code.focus();
        }catch(e){await loadCaptcha(register);throw e;}
      });
    });
    verify.addEventListener('submit',event=>{
      event.preventDefault();submit(verify,async()=>{
        if(!pending)throw new Error('Start again to request a code.');
        const type=pending.type;
        await api(type==='login'?'/auth/login/verify':'/auth/register/verify',{request_id:pending.id,code:verify.elements.code.value.trim()});
        pending=null;verify.reset();
        if(type==='register'){await switchTo('login');show('Account created. Sign in with your registered email and password.');return;}
        this.authenticated=true;this.mode='admin';gate.hidden=true;await startAuthenticatedDashboard();
      });
    });
    this.resetAuthView=()=>switchTo('login');
    document.getElementById('rw-password-toggle').addEventListener('click', () => {
      const field = document.getElementById('rw-login-password');
      const visible = field.type === 'password';
      field.type = visible ? 'text' : 'password';
      document.getElementById('rw-password-toggle').textContent = visible ? 'Hide' : 'Show';
    });
    try {
      const response = await fetch(`${RoadWatchAPI.baseURL}/auth/me`, {credentials:'include', signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(5500) : undefined});
      if (this.mode === 'guest') return false;
      if (response.ok) { this.authenticated = true; this.mode = "admin"; gate.hidden = true; return true; }
    } catch (_) { /* Show login; do not bypass the server. */ }
    if (this.mode === 'guest') return false;
    gate.hidden = false;
    const fromSubscription = new URLSearchParams(location.search).get('register')==='1';
    if(fromSubscription){
      const url=new URL(location.href);url.searchParams.delete('register');
      history.replaceState(null,'',url.pathname+url.search+url.hash);
      await switchTo('register');if(this.mode!=='guest')register.elements.full_name.focus();
    }else{await loadCaptcha(form);if(this.mode!=='guest')document.getElementById('rw-login-username').focus();}
    return false;
  },
  expire() { if (!this.authenticated) return; this.authenticated = false; this.mode = null; document.getElementById('login-gate').hidden = false; this.resetAuthView?.(); },
  attachAccountMenu() {
    const button = document.getElementById('rw-account-menu');
    if (!button) return;
    button.addEventListener('click', async () => {
      if (this.mode === 'guest') { window.RoadWatchGuest?.exit(); return; }
      try { await fetch(`${RoadWatchAPI.baseURL}/auth/logout`, {method:'POST',credentials:'include'}); } catch (_) {}
      location.assign(location.pathname);
    });
  }
};
window.RoadWatchAuth = RoadWatchAuth;
async function startAuthenticatedDashboard() {
  await loadComponent('navbar-container','components/navbar.html');
  initializeNavigation(); initializeRefreshButton(); RoadWatchAuth.attachAccountMenu();
  const desiredPage = location.hash.slice(1).trim();
  const page = (typeof getPageFileName === 'function' && getPageFileName(desiredPage)) ? desiredPage : 'home';
  if (location.hash !== `#${page}`) history.replaceState(null, '', `${location.pathname}${location.search}#${page}`);
  setActiveNavigation(page); await loadPage(page);
}
