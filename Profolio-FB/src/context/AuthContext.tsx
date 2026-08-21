"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, onSnapshot, setDoc, updateDoc, deleteField, serverTimestamp } from "firebase/firestore";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  userRole: string;
  accountStatus: string;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  userRole: "user",
  accountStatus: "active",
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [userRole, setUserRole] = useState<string>("user");
  const [accountStatus, setAccountStatus] = useState<string>("active");

  useEffect(() => {
    let unsubDoc: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);

        const uRef = doc(db, "users", currentUser.uid);

        // Listen for real-time changes to user document
        unsubDoc = onSnapshot(uRef, async (snap) => {
          if (!snap.exists()) {
            // User document was deleted by Admin! Auto logout!
            console.warn("User record deleted by Admin. Logging out...");
            setUser(null);
            setUserRole("user");
            setAccountStatus("active");
            await signOut(auth);
            setLoading(false);
          } else {
            const data = snap.data();
            setUserRole(data.role || "user");

            // Self-Deactivated or Self-Deleted Account: Direct re-registration & auto-reactivation on login!
            const isSelfDeactivated = data.accountStatus === "deactivated" && data.deactivatedBy === "self";
            const isSelfDeleted = data.accountStatus === "deleted" && (data.deletedBy === "self" || data.deletedBySelf || !data.wasDeletedByAdmin);

            if (isSelfDeactivated || isSelfDeleted) {
              try {
                const restoredPortfolioStatus = isSelfDeactivated ? (data.previousPortfolioStatus || "approved") : "draft";
                await updateDoc(uRef, {
                  accountStatus: "active",
                  isDeactivated: false,
                  isDeleted: false,
                  wasDeletedByAdmin: false,
                  deletedBySelf: false,
                  portfolioStatus: restoredPortfolioStatus,
                  "portfolioData.portfolioStatus": restoredPortfolioStatus,
                  deactivatedBy: deleteField(),
                  deletedBy: deleteField(),
                });
                setAccountStatus("active");
              } catch (err) {
                console.error("Error auto-restoring user account:", err);
                setAccountStatus(data.accountStatus || "active");
              }
            } else {
              setAccountStatus(data.accountStatus || "active");
            }
            setLoading(false);
          }
        }, async (err) => {
          console.error("Auth snapshot error:", err);
          setLoading(false);
        });
      } else {
        setUser(null);
        setUserRole("user");
        setAccountStatus("active");
        if (unsubDoc) unsubDoc();
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubDoc) unsubDoc();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, userRole, accountStatus }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
