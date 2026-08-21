"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { PortfolioCMS } from "@/components/PortfolioCMS";
import { Button } from "@/components/ui/button";
import { formatImageUrl } from "@/lib/imageUtils";
import { signInWithGoogle, logout, db } from "@/lib/firebase";
import { doc, getDoc, deleteDoc, updateDoc, collection, getDocs, onSnapshot } from "firebase/firestore";
import Link from "next/link";
import { toast } from "react-hot-toast";
import {
  LogIn,
  Lock,
  Sparkles,
  ExternalLink,
  LogOut,
  Mail,
  Shield,
  Clock,
  Trash2,
  AlertTriangle,
  XCircle,
  RotateCcw,
  Settings,
  Heart,
  EyeOff,
  UserX,
} from "lucide-react";

export default function DashboardPage() {
  const { user, loading: authLoading, accountStatus } = useAuth();
  const [overrideStatus, setOverrideStatus] = useState<string | null>(null);
  const activeAccountStatus = overrideStatus || accountStatus;
  const [userRole, setUserRole] = useState<string>("user");
  const [displayName, setDisplayName] = useState<string>("");
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState<boolean>(true);

  // Dashboard Tabs: "builder" vs "saved_posts"
  const [dashboardTab, setDashboardTab] = useState<"builder" | "saved_posts">("builder");

  // Privacy State
  const [isPrivate, setIsPrivate] = useState<boolean>(true);
  const [showPrivacyConfirmModal, setShowPrivacyConfirmModal] = useState<boolean>(false);
  const [updatingPrivacy, setUpdatingPrivacy] = useState<boolean>(false);

  // Modals State
  const [showLogoutModal, setShowLogoutModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showDeleteOrDeactivateModal, setShowDeleteOrDeactivateModal] = useState<boolean>(false);
  const [showDeactivateWarningModal, setShowDeactivateWarningModal] = useState<boolean>(false);
  const [showSelfDeleteModal, setShowSelfDeleteModal] = useState<boolean>(false);

  const [deletingAccount, setDeletingAccount] = useState<boolean>(false);
  const [deactivatingAccount, setDeactivatingAccount] = useState<boolean>(false);

  // Liked Portfolios & Builder CMS State
  const [likedPortfolios, setLikedPortfolios] = useState<any[]>([]);
  const [loadingLiked, setLoadingLiked] = useState<boolean>(false);
  const [savedPostsTabTitle, setSavedPostsTabTitle] = useState<string>("Liked Portfolios");
  const [profileTabPortfolioLabel, setProfileTabPortfolioLabel] = useState<string>("Your Portfolio");
  const [showFounderTag, setShowFounderTag] = useState<boolean>(true);

  // Image Fallback States
  const [mainPhotoBroken, setMainPhotoBroken] = useState<boolean>(false);
  const [brokenLikedPhotos, setBrokenLikedPhotos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function fetchUserData() {
      if (!user) return;
      try {
        const userRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(userRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserRole(data.role || "user");
          setDisplayName(data.displayName || user.displayName || "Member");
          const photoOverride = data.customPhotoURL || data.portfolioData?.customPhotoURL;
          setCustomPhoto(photoOverride || null);
          setIsPrivate(data.isPrivate ?? data.portfolioData?.isPrivate ?? true);
          setShowFounderTag(data.showFounderTag !== false);
        }

        // Fetch Builder Settings CMS for tab titles
        const builderSnap = await getDoc(doc(db, "settings", "builder"));
        if (builderSnap.exists()) {
          const bData = builderSnap.data();
          if (bData.savedPostsTabTitle) setSavedPostsTabTitle(bData.savedPostsTabTitle);
          if (bData.profileTabPortfolioLabel) setProfileTabPortfolioLabel(bData.profileTabPortfolioLabel);
        }
      } catch (err) {
        console.error("Error fetching user data:", err);
      } finally {
        setLoadingData(false);
      }
    }

    if (!authLoading) {
      fetchUserData();
    }
  }, [user, authLoading]);

  // Real-Time Liked Portfolios Listener
  useEffect(() => {
    if (!user) return;
    setLoadingLiked(true);
    const unsub = onSnapshot(
      collection(db, "users", user.uid, "liked_portfolios"),
      (snap: any) => {
        const list = snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
        setLikedPortfolios(list);
        setLoadingLiked(false);
      },
      (err: any) => {
        console.error("Error in liked_portfolios listener:", err);
        setLoadingLiked(false);
      }
    );
    return () => unsub();
  }, [user]);

  // Handle Account Deactivation (Temporary)
  const handleConfirmDeactivateAccount = async () => {
    if (!user) return;
    if (isMasterAdmin || userRole === "admin") {
      toast.error("Admins cannot deactivate their account!");
      return;
    }
    setDeactivatingAccount(true);
    try {
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      const currentPortStatus = userSnap.exists() ? (userSnap.data().portfolioStatus || "approved") : "approved";

      await updateDoc(userRef, {
        accountStatus: "deactivated",
        isDeactivated: true,
        deactivatedBy: "self",
        previousPortfolioStatus: currentPortStatus,
        portfolioStatus: "paused",
        "portfolioData.portfolioStatus": "paused",
      });
      toast("⏸️ Account deactivated! Profile is hidden from viewers. Log in again anytime to automatically reactivate your account.", {
        icon: "⏸️",
        duration: 5000,
        style: { borderRadius: "16px", background: "#f97316", color: "#ffffff", fontWeight: "bold", fontSize: "12px" },
      });
      setShowDeactivateWarningModal(false);
      setShowDeleteOrDeactivateModal(false);
      setShowSettingsModal(false);
      await logout();
    } catch (err) {
      console.error("Error deactivating account:", err);
      toast.error("Failed to deactivate account.");
    } finally {
      setDeactivatingAccount(false);
    }
  };

  // Handle Self Account Deletion from Danger Zone
  const handleConfirmSelfDeleteAccount = async () => {
    if (!user) return;
    setDeletingAccount(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        accountStatus: "deleted",
        isDeleted: true,
        deletedBy: "self",
        deletedBySelf: true,
        wasDeletedByAdmin: false,
        portfolioStatus: "not_submitted",
        "portfolioData.portfolioStatus": "not_submitted",
      });
      toast.success("Your account has been deleted.");
      setShowSelfDeleteModal(false);
      setShowDeleteOrDeactivateModal(false);
      setShowSettingsModal(false);
      await logout();
    } catch (err) {
      console.error("Error deleting account:", err);
      toast.error("Failed to delete account. Please try again.");
    } finally {
      setDeletingAccount(false);
    }
  };

  if (authLoading || (user && loadingData)) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 font-sans font-bold">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">Loading Your Profile...</p>
        </div>
      </div>
    );
  }

  // Guest User Login Prompt Screen
  if (!user) {
    return (
      <div className="flex-1 max-w-md w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-0.5 text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              <span>Profolio</span>
              <span className="text-emerald-500 font-extrabold text-4xl leading-none">.</span>
            </div>
            <div className="p-3 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 w-max mx-auto border border-emerald-300 dark:border-emerald-800">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Login Required to Access Profile
            </h2>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Please login with Google to access your Profolio Profile, build your interactive CV, and manage your portfolio.
            </p>
          </div>

          <Button
            onClick={signInWithGoogle}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-3.5 rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
          >
            <LogIn className="w-4 h-4" />
            <span>Login with Google</span>
          </Button>

          <Link href="/" className="block text-xs font-extrabold text-zinc-500 hover:text-emerald-600 dark:hover:text-emerald-400 pt-2">
            Back to Homepage
          </Link>
        </div>
      </div>
    );
  }

  // Handle Account Privacy Toggle Confirmation
  const handleConfirmTogglePrivacy = async () => {
    if (!user) return;
    setUpdatingPrivacy(true);
    try {
      const nextPrivate = !isPrivate;
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        isPrivate: nextPrivate,
        "portfolioData.isPrivate": nextPrivate,
      });
      setIsPrivate(nextPrivate);
      toast.success(nextPrivate ? "Account set to Private 🔒" : "Account set to Public 🌐");
      setShowPrivacyConfirmModal(false);
    } catch (err) {
      console.error("Error updating account privacy:", err);
      toast.error("Failed to update account privacy.");
    } finally {
      setUpdatingPrivacy(false);
    }
  };

  // Handle Master Admin Toggle Founder Tag Visibility
  const handleToggleFounderTag = async () => {
    if (!user) return;
    try {
      const nextTag = !showFounderTag;
      await updateDoc(doc(db, "users", user.uid), {
        showFounderTag: nextTag,
      });
      setShowFounderTag(nextTag);
      toast.success(
        nextTag
          ? "Founder tag will now be shown on your profile 👑"
          : "Founder tag hidden from profile 🔒"
      );
    } catch (err) {
      console.error("Error toggling Founder tag:", err);
      toast.error("Failed to update Founder tag visibility.");
    }
  };

  // Deleted User Warning & Request to Re-Register Screen
  if (activeAccountStatus === "deleted") {
    return (
      <div className="flex-1 max-w-md w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-red-300 dark:border-red-900/60 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 w-max mx-auto border border-red-300">
            <UserX className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Your account has been deleted.
            </h2>
            <p className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
              Re-request for re-registering.
            </p>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed pt-1">
              Your account was deleted by Admin. Submit a request to the Admin for account re-registration and access approval.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <Button
              onClick={async () => {
                if (!user) return;
                try {
                  await updateDoc(doc(db, "users", user.uid), {
                    accountStatus: "reapproval_pending"
                  });
                  setOverrideStatus("reapproval_pending");
                  toast.success("Re-registration request submitted to Admin! ⏳");
                } catch (err) {
                  toast.error("Failed to submit request.");
                }
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3.5 rounded-2xl shadow-md flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Submit Re-registration Request 🔄</span>
            </Button>

            <Button
              onClick={logout}
              variant="outline"
              className="w-full border-zinc-300 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3.5 rounded-2xl"
            >
              Sign Out Now
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Deactivated User Warning & Re-registration Request Screen
  if (activeAccountStatus === "deactivated") {
    return (
      <div className="flex-1 max-w-md w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-orange-300 dark:border-orange-900/60 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 w-max mx-auto border border-orange-300">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Your account has been deactivated by admin.
            </h2>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Access to your portfolio dashboard is temporarily restricted. You can submit a re-registration request to the Admin for approval.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <Button
              onClick={async () => {
                if (!user) return;
                try {
                  await updateDoc(doc(db, "users", user.uid), {
                    accountStatus: "reapproval_pending"
                  });
                  setOverrideStatus("reapproval_pending");
                  toast.success("Re-registration request submitted to Admin! ⏳");
                } catch (err) {
                  toast.error("Failed to submit request.");
                }
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Submit Re-registration Request</span>
            </Button>

            <Button
              onClick={logout}
              variant="outline"
              className="w-full border-zinc-300 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3 rounded-2xl"
            >
              Sign Out Now
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Admin-Deleted User Pending Reapproval Notice Screen
  if (activeAccountStatus === "reapproval_pending") {
    return (
      <div className="flex-1 max-w-md w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-900/60 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
            <Clock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Account Re-Registration Pending Approval ⏳
            </h2>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Your account was previously deleted by the Admin. Account re-registration is pending Admin approval. Kindly wait for approval or contact the Admin.
            </p>
          </div>

          <Button
            onClick={logout}
            variant="outline"
            className="w-full border-zinc-300 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3 rounded-2xl"
          >
            Logout for Now
          </Button>
        </div>
      </div>
    );
  }

  // Rejected Re-registration Screen
  if (activeAccountStatus === "reapproval_rejected") {
    return (
      <div className="flex-1 max-w-md w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-red-300 dark:border-red-900/60 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 w-max mx-auto border border-red-300">
            <XCircle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Account Access Request Rejected
            </h2>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Your account re-registration request has been rejected by the Admin. Access to Profolio is currently restricted. You may submit a new request to the Admin to review your account access.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <Button
              onClick={async () => {
                if (!user) return;
                try {
                  await updateDoc(doc(db, "users", user.uid), {
                    accountStatus: "reapproval_pending"
                  });
                  setOverrideStatus("reapproval_pending");
                  toast.success("New re-registration request submitted to Admin! ⏳");
                } catch (err) {
                  toast.error("Failed to submit request.");
                }
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3.5 rounded-2xl shadow-md flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Request Access Again 🔄</span>
            </Button>

            <Button
              onClick={logout}
              variant="outline"
              className="w-full border-zinc-300 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3.5 rounded-2xl"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const ALLOWED_ADMIN_EMAILS = ["abdullahone2006@gmail.com", "admin.saamio@gmail.com"];
  const activePhoto = formatImageUrl(customPhoto || user.photoURL);
  const userEmail = (user.email || "").toLowerCase().trim();
  const isMasterAdmin = ALLOWED_ADMIN_EMAILS.includes(userEmail);

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 font-sans font-bold pb-32">
      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                Logout from Profolio
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Are you sure you want to log out of your Profolio account? All your draft progress is saved.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowLogoutModal(false)}
                className="text-xs font-extrabold px-5 py-2.5 rounded-xl border-zinc-300"
              >
                Cancel
              </Button>
              <Button
                onClick={logout}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-md"
              >
                Confirm Logout
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Account Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-emerald-500" />
                <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                  Account Settings
                </h2>
              </div>
              <Button
                onClick={() => setShowSettingsModal(false)}
                variant="ghost"
                size="sm"
                className="text-zinc-500 font-bold"
              >
                ✕ Close
              </Button>
            </div>

            {/* Account Privacy Settings Section */}
            <div className="space-y-3 pb-5 border-b border-zinc-100 dark:border-zinc-800">
              <div className="space-y-0.5">
                <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-emerald-500" />
                  <span>Account Privacy Settings</span>
                </h3>
                <p className="text-[11px] font-semibold text-zinc-500">
                  Control whether your detailed sections are visible publicly or locked to viewers.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
                <div>
                  {isPrivate ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-amber-100 text-amber-700 border border-amber-300">
                      <span>Private Profile</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300">
                      <span>Public Profile</span>
                    </span>
                  )}
                </div>

                <Button
                  onClick={() => setShowPrivacyConfirmModal(true)}
                  variant="outline"
                  className={`text-xs font-extrabold px-4 py-2 rounded-xl shrink-0 ${
                    isPrivate
                      ? "border-emerald-300 text-emerald-600 hover:bg-emerald-50"
                      : "border-amber-300 text-amber-600 hover:bg-amber-50"
                  }`}
                >
                  {isPrivate ? "Make Public" : "Make Private"}
                </Button>
              </div>
            </div>

            {/* Master Admin Founder Tag Settings Section */}
            {isMasterAdmin && (
              <div className="space-y-3 pb-5 border-b border-zinc-100 dark:border-zinc-800">
                <div className="space-y-0.5">
                  <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    <span>Founder Tag Visibility</span>
                  </h3>
                  <p className="text-[11px] font-semibold text-zinc-500">
                    Choose whether to show or hide the "Founder of Profolio by Saamio" subtitle tag on your live portfolio profile.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 flex items-center justify-between gap-4">
                  <div>
                    <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full ${showFounderTag ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-zinc-100 text-zinc-600 border border-zinc-300"}`}>
                      <span>{showFounderTag ? "Shown on Profile 👑" : "Hidden from Profile 🔒"}</span>
                    </span>
                  </div>

                  <Button
                    onClick={handleToggleFounderTag}
                    variant="outline"
                    className={`text-xs font-extrabold px-4 py-2 rounded-xl shrink-0 ${
                      showFounderTag
                        ? "border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                        : "border-emerald-300 text-emerald-600 hover:bg-emerald-50"
                    }`}
                  >
                    {showFounderTag ? "Hide Tag" : "Show Tag"}
                  </Button>
                </div>
              </div>
            )}

            {/* Danger Zone: Account Deactivation & Self Deletion */}
            {!isMasterAdmin && (
              <div className="space-y-4 pb-5 border-b border-zinc-100 dark:border-zinc-800">
                <div className="space-y-1 text-center">
                  <h3 className="text-xs font-extrabold text-red-600 uppercase tracking-wider">
                    Account Danger Zone
                  </h3>
                  <p className="text-xs font-semibold text-zinc-500">
                    Manage your account visibility and permanent account status options below.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-red-50/50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 space-y-3 text-center">
                  <p className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                    Deactivate or Delete Profolio Account
                  </p>

                  <Button
                    onClick={() => setShowDeleteOrDeactivateModal(true)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md"
                  >
                    Manage Account Status
                  </Button>
                </div>
              </div>
            )}

            {/* Account Session Logout Option */}
            <div className="space-y-3">
              <div className="space-y-0.5 text-center">
                <h3 className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                  Account Session
                </h3>
                <p className="text-xs font-semibold text-zinc-500">
                  Sign out of your active Profolio session on this device.
                </p>
              </div>

              <Button
                onClick={() => {
                  setShowSettingsModal(false);
                  setShowLogoutModal(true);
                }}
                variant="outline"
                className="w-full border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-extrabold text-xs py-3 rounded-2xl flex items-center justify-center gap-2"
              >
                <span>Logout from Profolio</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Privacy Confirmation Modal */}
      {showPrivacyConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="p-3.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
              <Lock className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {isPrivate ? "Make Account Public?" : "Make Account Private?"}
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {isPrivate
                  ? "Making your account Public will allow recruiters and visitors to view your full academic timeline, work experiences, and project repositories."
                  : "Making your account Private will lock your academic timeline, work experiences, and project repositories from public viewers. Only basic profile info will be shown."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowPrivacyConfirmModal(false)}
                className="w-full sm:w-auto text-xs font-extrabold px-5 py-2.5 rounded-xl border-zinc-300 whitespace-normal text-center break-words"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmTogglePrivacy}
                disabled={updatingPrivacy}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-md whitespace-normal text-center break-words"
              >
                {updatingPrivacy
                  ? "Updating..."
                  : isPrivate
                  ? "Confirm & Make Public"
                  : "Confirm & Set Private"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete vs Deactivate Dual Choice Modal */}
      {showDeleteOrDeactivateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="p-3.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                Deactivate or Delete Account?
              </h3>
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Select an option below to view detailed warning & confirm:
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <Button
                onClick={() => {
                  setShowDeleteOrDeactivateModal(false);
                  setShowDeactivateWarningModal(true);
                }}
                variant="outline"
                className="w-full h-auto min-h-[44px] border-amber-300 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950 font-extrabold text-xs py-3 px-4 rounded-2xl flex items-center justify-center gap-2 whitespace-normal text-center leading-snug break-words"
              >
                <EyeOff className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="break-words">Deactivate Account Temporarily</span>
              </Button>

              <Button
                onClick={() => {
                  setShowDeleteOrDeactivateModal(false);
                  setShowSelfDeleteModal(true);
                }}
                className="w-full h-auto min-h-[44px] bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs py-3 px-4 rounded-2xl shadow-md flex items-center justify-center gap-2 whitespace-normal text-center leading-snug break-words"
              >
                <UserX className="w-4 h-4 shrink-0" />
                <span className="break-words">Delete Account Permanently</span>
              </Button>
            </div>

            <Button onClick={() => setShowDeleteOrDeactivateModal(false)} variant="ghost" className="text-xs font-bold text-zinc-400">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Detailed Deactivate Warning Pop-Up Modal */}
      {showDeactivateWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-900/60 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="p-3.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
              <EyeOff className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                Confirm Account Deactivation
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Deactivating your account will hide your profile from all public viewers, talent directory searches, and custom portfolio links immediately. Your saved data remains 100% safe. You can reactivate anytime simply by logging back in!
              </p>
            </div>

            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowDeactivateWarningModal(false)}
                className="w-full sm:w-auto text-xs font-extrabold px-5 py-2.5 rounded-xl border-zinc-300"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmDeactivateAccount}
                disabled={deactivatingAccount}
                className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-md"
              >
                {deactivatingAccount ? "Deactivating..." : "Confirm & Deactivate Now"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Permanent Delete Warning Pop-Up Modal */}
      {showSelfDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-red-400 dark:border-red-900 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="p-3.5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 w-max mx-auto border border-red-300">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-red-600">
                WARNING: Permanent Account Deletion ⚠️
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                This action CANNOT be undone! All your portfolio entries, academic timeline, certificates, skills, work experience, and account data will be permanently erased forever.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowSelfDeleteModal(false)}
                className="w-full sm:w-auto text-xs font-extrabold px-5 py-2.5 rounded-xl border-zinc-300 whitespace-normal text-center break-words"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmSelfDeleteAccount}
                disabled={deletingAccount}
                className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-md whitespace-normal text-center break-words"
              >
                {deletingAccount ? "Deleting..." : "PERMANENTLY DELETE MY ACCOUNT 🗑️"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Profile Header Card - Centered Vertical Stack Layout */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-4 shadow-sm max-w-full overflow-hidden">
        {/* 1. Profile Picture on Top */}
        {activePhoto && !mainPhotoBroken ? (
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-emerald-500 overflow-hidden shadow-md shrink-0">
            <img
              src={activePhoto}
              alt={displayName}
              className="w-full h-full object-cover"
              onError={() => setMainPhotoBroken(true)}
            />
          </div>
        ) : (
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-emerald-100 dark:bg-emerald-950 border-4 border-emerald-500 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-extrabold text-3xl shadow-md shrink-0">
            {displayName ? displayName.charAt(0).toUpperCase() : "U"}
          </div>
        )}

        {/* 2. Straight Display Name, Role, and Email Stack */}
        <div className="space-y-1.5 w-full max-w-md mx-auto">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight break-words">
            {displayName}
          </h1>

          {isMasterAdmin && showFounderTag && (
            <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
          )}

          {/* 3. Role Badge Below Name */}
          <div className="pt-0.5">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 capitalize">
              <Shield className="w-3.5 h-3.5" />
              <span>{userRole}</span>
            </span>
          </div>

          {/* 4. Email Below Role */}
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 pt-1 break-words">
            {user.email}
          </p>
        </div>

        {/* 5. View Live Profolio & Settings Buttons Below Email (No External Logout!) */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 w-full max-w-sm">
          <Link href={`/portfolio/${user.uid}?preview=true`} className="w-full sm:w-auto">
            <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 px-6 rounded-2xl shadow-md flex items-center justify-center gap-2">
              <span>View Live Profolio</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </Link>

          <Button
            onClick={() => setShowSettingsModal(true)}
            variant="outline"
            className="w-full sm:w-auto border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-extrabold text-xs py-3 px-6 rounded-2xl flex items-center justify-center gap-1.5"
          >
            <Settings className="w-4 h-4 text-emerald-500" />
            <span>Settings</span>
          </Button>
        </div>
      </div>

      {/* Main Dashboard Navigation Tabs */}
      <div className="flex items-center gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <button
          onClick={() => setDashboardTab("builder")}
          className={`pb-2.5 text-sm font-extrabold transition-all relative flex items-center gap-2 ${
            dashboardTab === "builder"
              ? "text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500"
              : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          }`}
        >
          <span>{profileTabPortfolioLabel}</span>
        </button>

        <button
          onClick={() => setDashboardTab("saved_posts")}
          className={`pb-2.5 text-sm font-extrabold transition-all relative flex items-center gap-2 ${
            dashboardTab === "saved_posts"
              ? "text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500"
              : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          }`}
        >
          <span>{savedPostsTabTitle} ({likedPortfolios.length})</span>
        </button>
      </div>

      {/* Tab 1: Interactive Portfolio & CV Builder Engine */}
      {dashboardTab === "builder" && <PortfolioCMS />}

      {/* Tab 2: Liked Portfolios & Saved Posts Grid */}
      {dashboardTab === "saved_posts" && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
              <span>Liked Portfolios & Saved Creator Profiles</span>
            </h2>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Quick access to creator portfolios you have liked in the talent directory.
            </p>
          </div>

          {loadingLiked ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : likedPortfolios.length === 0 ? (
            <div className="p-10 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-center space-y-2">
              <Heart className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mx-auto" />
              <h3 className="text-sm font-extrabold text-zinc-700 dark:text-zinc-300">No Liked Portfolios Yet</h3>
              <p className="text-xs font-semibold text-zinc-400 max-w-sm mx-auto">
                Explore the talent directory and click the heart icon on creator profiles to save them here!
              </p>
              <Link href="/portfolios">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-5 py-2 rounded-xl mt-2">
                  Explore Talent Directory
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {likedPortfolios.map((item) => {
                const photo = formatImageUrl(item.customPhotoURL || item.photoURL);
                const isBroken = brokenLikedPhotos[item.id];

                return (
                  <div key={item.id} className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3 min-w-0">
                      {photo && !isBroken ? (
                        <img
                          src={photo}
                          alt={item.displayName}
                          className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 shrink-0"
                          onError={() => setBrokenLikedPhotos((prev) => ({ ...prev, [item.id]: true }))}
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-extrabold text-base flex items-center justify-center border-2 border-emerald-500 shrink-0">
                          {item.displayName ? item.displayName.charAt(0).toUpperCase() : "U"}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50 truncate">{item.displayName}</h4>
                        <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">{item.headline || "Software Creator"}</p>
                      </div>
                    </div>

                    <Link href={`/portfolio/${item.targetUid || item.id}`}>
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shrink-0">
                        View
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
