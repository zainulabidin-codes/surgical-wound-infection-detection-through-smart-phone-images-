import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCAdY4Kt-l5TDOnWz4HE5xAq4QexClbHB4",
  authDomain: "clinical-curator-49729.firebaseapp.com",
  projectId: "clinical-curator-49729",
  storageBucket: "clinical-curator-49729.firebasestorage.app",
  messagingSenderId: "93786858525",
  appId: "1:93786858525:web:34f86e3e9949f4d67152f4"
};

// Prevent duplicate initialization on hot reload
const app = firebase.apps.length === 0
  ? firebase.initializeApp(firebaseConfig)
  : firebase.app();

const auth = firebase.auth();
const db = firebase.firestore();

export { auth, db };
export default app;

