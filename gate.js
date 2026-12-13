/* Front door owner gate. Same Firebase project and owner check as the S2G Tracker and Studio Desk
   (s2g/sync/owner-board.js): a verified Google account whose uid hashes to the owner digest.
   Sign-in is shared with /s2g/ because Firebase keeps it per origin. This only controls what the
   page shows; the HTML is public in the repository, so never put private data here. */
(() => {
  'use strict';
  const allow = '8488b6cf4df16ca7464026634e39fdab0416ecab82033fb56f666860ac521dee';
  const root = document.documentElement, $ = id => document.getElementById(id);
  const msg = $('gate-msg'), btn = $('gate-btn');
  const say = (text, action) => { msg.textContent = text; btn.hidden = !action; if (action) btn.textContent = action; };
  const lock = () => root.classList.remove('owner-open');
  const digest = async uid => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('s2g-owner/v1:' + uid)))]
    .map(b => b.toString(16).padStart(2, '0')).join('');
  let serial = 0, auth;
  function tick() {
    const d = new Date(), p = n => String(n).padStart(2, '0'), c = $('clock');
    c.firstChild.nodeValue = p(d.getHours()) + ':' + p(d.getMinutes());
    c.querySelector('.sec').textContent = ':' + p(d.getSeconds());
    $('day').textContent = d.toLocaleDateString([], { weekday: 'long' });
    $('date').textContent = d.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
  }
  async function changed(user) {
    const id = ++serial; lock();
    if (!user) { say('Sign in with your S2G Google account.', 'Sign in with Google'); return; }
    say('Checking your Google sign-in…');
    try {
      await user.reload();
      const ok = user.emailVerified && user.providerData?.some(p => p.providerId === 'google.com') && await digest(user.uid) === allow;
      if (id !== serial) return;
      if (!ok) { say('This Google account does not have access.', 'Switch Google account'); return; }
      $('who').textContent = user.email || '';
      tick(); setInterval(tick, 1000);
      root.classList.add('owner-open');
    } catch { if (id === serial) say('Cannot verify sign-in. Check your connection and retry.', 'Retry'); }
  }
  btn.onclick = async () => {
    if (btn.textContent === 'Retry') { location.reload(); return; }
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await auth.signInWithPopup(provider);
    } catch { say('Sign-in did not finish. Allow the Google popup and try again.', 'Sign in with Google'); }
  };
  $('signout').onclick = () => auth && auth.signOut();
  try {
    if (!firebase.apps.length) firebase.initializeApp(GrindCloud.CONFIG);
    auth = firebase.auth();
    auth.onAuthStateChanged(changed, () => say('Cannot verify sign-in. Check your connection and retry.', 'Retry'));
  } catch { say('Sign-in is unavailable right now. Check your connection and retry.', 'Retry'); }
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
})();
