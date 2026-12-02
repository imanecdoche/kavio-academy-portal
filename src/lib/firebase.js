import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAuBiiXZZZiU8OfUAlC8PEvRUVZZFocYYM',
  authDomain: 'kavioapp.firebaseapp.com',
  projectId: 'kavioapp',
  storageBucket: 'kavioapp.firebasestorage.app',
  messagingSenderId: '882824628844',
  appId: '1:882824628844:web:f6bf5a448f6cff9a9b2649',
  measurementId: 'G-VBN4737LGS',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, 'default');
