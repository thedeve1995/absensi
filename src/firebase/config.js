import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBBGzFwfpd5vg50NDqydKmYWj57NNLXDcs",
  authDomain: "gurinvert.firebaseapp.com",
  projectId: "gurinvert",
  storageBucket: "gurinvert.appspot.com",
  messagingSenderId: "839051326604",
  appId: "1:839051326604:web:e2145284a9f4a6b6d937a9",
  measurementId: "G-SYDLHV3L7N"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
