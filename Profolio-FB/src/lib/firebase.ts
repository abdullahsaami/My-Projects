import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBGAuvvOK57UhbxrTZFJhgHxsLVDP7FxbQ",
  authDomain: "saamio-2012.firebaseapp.com",
  projectId: "saamio-2012",
  storageBucket: "saamio-2012.firebasestorage.app",
  messagingSenderId: "922953380406",
  appId: "1:922953380406:web:b194c9ff865998a5601e97",
  measurementId: "G-L0W0YBYCTE"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const MASTER_ADMIN_EMAIL = "abdullahone2006@gmail.com";

export const signInWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    console.log("User logged in:", user);

    if (user) {
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      const isMaster = user.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
      const assignedRole = isMaster ? "admin" : "user";
      const isNewUser = !userSnap.exists();

      if (isNewUser) {
        // Check if user was previously deleted by Admin
        const userEmail = (user.email ?? "").toLowerCase();
        const deletedRef = doc(db, "deleted_emails", userEmail);
        const deletedSnap = await getDoc(deletedRef);

        const wasDeletedByAdmin = deletedSnap.exists() && !isMaster;

        await setDoc(userRef, {
          email: user.email ?? "",
          displayName: user.displayName ?? "",
          photoURL: user.photoURL ?? "",
          role: assignedRole,
          isPrivate: true,
          // First-time users get active status and not_submitted portfolio!
          accountStatus: wasDeletedByAdmin ? "deleted" : "active",
          wasDeletedByAdmin: wasDeletedByAdmin,
          portfolioStatus: "not_submitted",
          bio: "",
          socialLinks: {},
          createdAt: serverTimestamp(),
          portfolioData: {
            isPrivate: true,
            portfolioStatus: "not_submitted",
          }
        });

        if (typeof window !== "undefined") {
          sessionStorage.removeItem("profolio_guest_mode");
          sessionStorage.setItem("profolio_login_event", "new_user");
        }
      } else {
        // Enforce role update if master admin
        await updateDoc(userRef, {
          role: assignedRole,
        });

        if (typeof window !== "undefined") {
          sessionStorage.removeItem("profolio_guest_mode");
          sessionStorage.removeItem("profolio_login_event");
        }
      }

      // Direct Homepage Redirection
      if (typeof window !== "undefined" && window.location.pathname !== "/") {
        window.location.href = "/";
      }
    }
    return user;
  } catch (error) {
    console.error("Error signing in with Google", error);
    throw error;
  }
};

export const logout = async () => {
  try {
    if (typeof window !== "undefined") {
      sessionStorage.clear();
      sessionStorage.setItem("profolio_guest_mode", "true");
      sessionStorage.setItem("profolio_guest_dismissed", "true");
      localStorage.removeItem("profolio_welcome_shown");
      localStorage.removeItem("profolio_login_event");
      localStorage.removeItem("guest_modal_dismissed");
    }
    await signOut(auth);
  } catch (error) {
    console.error("Error logging out", error);
  }
};
