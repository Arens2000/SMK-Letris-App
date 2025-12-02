// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDqSYC2gbjk_zoHaaGTI1FQr34ggBpiGjA",
  authDomain: "smk-letris-2-indonesia.firebaseapp.com",
  projectId: "smk-letris-2-indonesia",
  storageBucket: "smk-letris-2-indonesia.firebasestorage.app",
  messagingSenderId: "78817737345",
  appId: "1:78817737345:web:ad4f46b73840ebd80cab80",
  measurementId: "G-8R8NSLDXF2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;