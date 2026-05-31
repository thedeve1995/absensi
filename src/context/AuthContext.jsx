import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase/config";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sign up standard account
  async function register(email, password, name, role) {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Set display name in auth profile
    await updateProfile(user, { displayName: name });

    // Store custom user data in Firestore
    const userDocRef = doc(db, "users", user.uid);
    await setDoc(userDocRef, {
      uid: user.uid,
      displayName: name,
      email: email,
      role: role || "employee", // Default to employee
      createdAt: serverTimestamp()
    });

    // Fetch and merge profile
    const profile = {
      uid: user.uid,
      email: user.email,
      displayName: name,
      role: role || "employee"
    };
    setCurrentUser(profile);
    return user;
  }

  // Login standard account
  async function login(email, password) {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Fetch user profile from Firestore
    const userDocRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userDocRef);

    let role = "employee";
    let displayName = user.displayName || email.split("@")[0];

    if (userDoc.exists()) {
      const userData = userDoc.data();
      role = userData.role || "employee";
      displayName = userData.displayName || displayName;
    } else {
      // Fallback: If no document exists in Firestore (e.g. user was created manually in Firebase console),
      // we create a default employee document
      await setDoc(userDocRef, {
        uid: user.uid,
        displayName: displayName,
        email: email,
        role: "employee",
        createdAt: serverTimestamp()
      });
    }

    setCurrentUser({
      uid: user.uid,
      email: user.email,
      displayName: displayName,
      role: role
    });
    return user;
  }

  // Logout
  function logout() {
    return signOut(auth);
  }

  // Subscribe to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // Fetch custom details
          const docRef = doc(db, "users", user.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            setCurrentUser({
              uid: user.uid,
              email: user.email,
              displayName: data.displayName || user.displayName || user.email.split("@")[0],
              role: data.role || "employee"
            });
          } else {
            // Document doesn't exist yet (could be in middle of register)
            setCurrentUser({
              uid: user.uid,
              email: user.email,
              displayName: user.displayName || user.email.split("@")[0],
              role: "employee" // Default
            });
          }
        } catch (e) {
          console.error("Error fetching user profile:", e);
          setCurrentUser({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || user.email.split("@")[0],
            role: "employee"
          });
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    login,
    register,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
