import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// Import the functions you need from the SDKs you need
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAJ9pWZr6wMNzke9nSqZFh3odXeGw_r62E",
  authDomain: "nexayra-arc.firebaseapp.com",
  projectId: "nexayra-arc",
  storageBucket: "nexayra-arc.firebasestorage.app",
  messagingSenderId: "472183502233",    
  appId: "1:472183502233:web:1acc927e2d4730ac3e8f08",
  measurementId: "G-RWGNK48Z85"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;