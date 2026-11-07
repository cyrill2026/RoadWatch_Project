(function(){'use strict';
// Scroll the login's own document instead of the authenticated dashboard behind it.
document.getElementById('rv-return-login')?.addEventListener('click',e=>{e.preventDefault();document.getElementById('login-gate')?.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
// When navigating Home, the browser's outer scroll should begin beneath the existing top bar.
window.addEventListener('hashchange',()=>{if(location.hash==='#home')window.scrollTo({top:0,behavior:'instant'})});
})();
