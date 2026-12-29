import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { initializeAds } from './ads.js';
import { initializeAuth } from './auth.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCQCMp0ogwNvUirMfD0WMKSzs9Go0tQB6c',
  authDomain: 'christmas-rush.firebaseapp.com',
  projectId: 'christmas-rush',
  storageBucket: 'christmas-rush.firebasestorage.app',
  messagingSenderId: '234084020592',
  appId: '1:234084020592:web:16f1e05d93373e1e001fb5'
};

export async function initializeFirebase() {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  initializeAuth(auth);
  initializeAds(db);
}
