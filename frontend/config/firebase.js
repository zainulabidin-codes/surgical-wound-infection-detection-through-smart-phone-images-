import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCacsDjvqEmxzVWw_wHseN7S-W7WGAVYrw",
  authDomain: "med-ai-b497f.firebaseapp.com",
  projectId: "med-ai-b497f",
  storageBucket: "med-ai-b497f.firebasestorage.app",
  messagingSenderId: "591182698180",
  appId: "1:591182698180:web:c61984c0f064b827439b91"
};

// Prevent duplicate initialization on hot reload
const app = firebase.apps.length === 0
  ? firebase.initializeApp(firebaseConfig)
  : firebase.app();

const auth = firebase.auth();
const db = firebase.firestore();

export { auth, db };
export default app;

