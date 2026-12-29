import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'firebase/auth';

const ADMIN_EMAIL = 'adeeshakavihansa12@gmail.com';

export const isAdminUser = (user) =>
  Boolean(user && user.emailVerified && user.email === ADMIN_EMAIL);

export function initializeAuth(auth) {
  const signIn = () =>
    signInWithPopup(auth, new GoogleAuthProvider()).catch((error) => {
      alert(`Sign in failed: ${error.message}`);
    });

  window.signPrompt = () => {
    const view = window.gameBridge?.view;
    document.getElementById('signbox').style.display =
      window.gameBridge?.authReady && !auth.currentUser && (view === 'main' || view === 'dlg')
        ? 'block'
        : 'none';
  };

  onAuthStateChanged(auth, (user) => {
    window.cardName = user?.displayName || '';
    window.gameBridge.authReady = true;
    window.gameBridge.user = user;
    window.signPrompt();
    document.getElementById('gs').textContent = user
      ? `👤 ${(user.displayName || 'User').split(' ')[0]}`
      : 'G Sign in';

    document.getElementById('adm').style.display = isAdminUser(user) ? 'block' : 'none';
    if (!isAdminUser(user)) {
      document.getElementById('admin').style.display = 'none';
    }
  });

  document.getElementById('gs').onclick = () => {
    if (auth.currentUser) {
      if (confirm('Sign out?')) signOut(auth);
    } else {
      signIn();
    }
  };
  document.getElementById('gbtn').onclick = signIn;
  document.getElementById('sx').onclick = () => {
    document.getElementById('signbox').style.display = 'none';
  };
}
