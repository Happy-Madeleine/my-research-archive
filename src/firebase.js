import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyB-ITPdWXUxc_4xEd3W9qjc3gLxqvhsqnY',
  authDomain: 'my-research-archive.firebaseapp.com',
  projectId: 'my-research-archive',
  storageBucket: 'my-research-archive.firebasestorage.app',
  messagingSenderId: '232386815596',
  appId: '1:232386815596:web:53e3ad5f89468e96459a49',
};

export const ADMIN_EMAIL = 'elsa112234@gmail.com';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const db = getFirestore(app);
