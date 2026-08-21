"use client";

import React, { useEffect, useState, use } from "react";
import { db } from "@/lib/firebase";
import { doc, getDoc, updateDoc, increment, setDoc, deleteDoc } from "firebase/firestore";
import { motion } from "framer-motion";
import { formatImageUrl, formatCertificateEmbedUrl } from "@/lib/imageUtils";
import {
  GraduationCap,
  Briefcase,
  Globe,
  Award,
  BookOpen,
  Trophy,
  ExternalLink,
  MapPin,
  Calendar,
  Sparkles,
  School,
  Lock,
  Clock,
  UserCheck,
  UserX,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  Wrench,
  Heart,
  Code2,
  PauseCircle,
  AlertCircle,
  Share2,
  Plus,
  Minus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { toast } from "react-hot-toast";

const GithubIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const LinkedinIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.72a1.47 1.47 0 1 0 0 2.94 1.47 1.47 0 0 0 0-2.94Z" />
  </svg>
);

interface PrimarySchoolEntry {
  id?: string;
  schoolName: string;
  gradeRange?: string;
  category?: string;
  yearsAttended?: string;
  city?: string;
  country?: string;
}

interface SubjectMarkEntry {
  id?: string;
  subjectName: string;
  maxMarks: string;
  marksObtained: string;
}

interface SemesterSgpaEntry {
  id?: string;
  semesterName: string;
  sgpa: string;
}

interface DegreeEntry {
  id?: string;
  degreeName: string;
  institutionName?: string;
  status: string;
  completionYear?: string;
  overallCgpa?: string;
  semesters?: SemesterSgpaEntry[];
  city?: string;
  country?: string;
}

interface WorkExperienceEntry {
  id?: string;
  companyName: string;
  roleTitle: string;
  duration: string;
  description?: string;
}

interface CustomProjectEntry {
  id?: string;
  title: string;
  description: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  technologies?: string;
}

interface CertificationEntry {
  id?: string;
  title: string;
  issuer: string;
  credentialUrl?: string;
  certificateImageUrl?: string;
}

interface ServiceOfferedEntry {
  id?: string;
  title: string;
  description: string;
  priceRate?: string;
  isOpenToOrders?: boolean;
}

interface SpokenLanguageEntry {
  id?: string;
  languageName: string;
  fluency: string;
}

export default function PortfolioPage({ params }: { params: Promise<{ uid: string }> }) {
  const resolvedParams = use(params);
  const { uid } = resolvedParams;

  const { user } = useAuth();
  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Star / Like state
  const [likesCount, setLikesCount] = useState<number>(0);
  const [hasLiked, setHasLiked] = useState<boolean>(false);
  const [liking, setLiking] = useState<boolean>(false);

  // Collapsible Certificate & Project State
  const [openCertPreviews, setOpenCertPreviews] = useState<Record<string, boolean>>({});
  const [openProjectPreviews, setOpenProjectPreviews] = useState<Record<string, boolean>>({});

  // Collapsible Section State (Default Collapsed for clean mobile layout)
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const toggleSectionCollapse = (secKey: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [secKey]: prev[secKey] === undefined ? false : !prev[secKey],
    }));
  };

  useEffect(() => {
    async function fetchPortfolio() {
      if (!uid) return;
      try {
        const userRef = doc(db, "users", uid);
        const docSnap = await getDoc(userRef);

        if (!docSnap.exists()) {
          setError("Portfolio not found.");
          setLoading(false);
          return;
        }

        const data = docSnap.data();
        setProfileData(data);
        setLikesCount(data.likesCount || 0);

        // Check if current logged in user or guest has liked this portfolio
        let guestId = typeof window !== "undefined" ? localStorage.getItem("profolio_guest_id") : null;
        if (!guestId && typeof window !== "undefined") {
          guestId = "guest_" + Math.random().toString(36).substring(2, 11);
          localStorage.setItem("profolio_guest_id", guestId);
        }

        const activeLikerId = user ? user.uid : guestId;
        if (activeLikerId) {
          const likeDocRef = doc(db, "users", uid, "likes", activeLikerId);
          const likeSnap = await getDoc(likeDocRef);
          setHasLiked(likeSnap.exists());
        }
      } catch (err) {
        console.error("Error fetching portfolio:", err);
        setError("Failed to load portfolio.");
      } finally {
        setLoading(false);
      }
    }

    fetchPortfolio();
    trackCreatorInteraction();
  }, [uid, user]);

  const trackCreatorInteraction = async () => {
    if (!uid) return;
    try {
      const userRef = doc(db, "users", uid);
      await updateDoc(userRef, { interactionCount: increment(1) });
    } catch (err) {
      console.error("Error tracking interaction:", err);
    }
  };

  const handleToggleLike = async () => {
    if (liking || !uid) return;
    setLiking(true);

    let guestId = typeof window !== "undefined" ? localStorage.getItem("profolio_guest_id") : null;
    if (!guestId && typeof window !== "undefined") {
      guestId = "guest_" + Math.random().toString(36).substring(2, 11);
      localStorage.setItem("profolio_guest_id", guestId);
    }

    const activeLikerId = user ? user.uid : guestId;
    if (!activeLikerId) return;

    const likeDocRef = doc(db, "users", uid, "likes", activeLikerId);
    const userRef = doc(db, "users", uid);

    try {
      if (hasLiked) {
        await deleteDoc(likeDocRef);
        if (user) {
          try {
            await deleteDoc(doc(db, "users", user.uid, "liked_portfolios", uid));
            await deleteDoc(doc(db, "users", user.uid, "user_likes", uid));
          } catch (e) {}
        }
        await updateDoc(userRef, { likesCount: increment(-1) });
        setLikesCount((prev) => Math.max(0, prev - 1));
        setHasLiked(false);
        toast.success("Unliked portfolio");
      } else {
        await setDoc(likeDocRef, {
          likerId: activeLikerId,
          isGuest: !user,
          guestId: guestId,
          likedAt: new Date(),
        });
        if (user) {
          try {
            await setDoc(doc(db, "users", user.uid, "liked_portfolios", uid), {
              targetUid: uid,
              displayName: profileData.displayName || "Creator",
              email: profileData.email || "",
              photoURL: profileData.customPhotoURL || profileData.photoURL || "",
              customPhotoURL: profileData.customPhotoURL || profileData.photoURL || "",
              headline: profileData.headline || "",
              location: profileData.location || "",
              likesCount: likesCount + 1,
              likedAt: new Date(),
            });
            await setDoc(doc(db, "users", user.uid, "user_likes", uid), {
              targetUid: uid,
              likedAt: new Date(),
            });
          } catch (e) {}
        }
        await updateDoc(userRef, { likesCount: increment(1) });
        setLikesCount((prev) => prev + 1);
        setHasLiked(true);
        toast.success("Liked portfolio! ❤️");
      }
    } catch (err) {
      console.error("Error toggling like:", err);
      toast.error("Failed to update like.");
    } finally {
      setLiking(false);
    }
  };

  const toggleCertPreview = (certId: string) => {
    setOpenCertPreviews((prev) => ({ ...prev, [certId]: !prev[certId] }));
  };

  const toggleProjectPreview = (projId: string) => {
    setOpenProjectPreviews((prev) => ({ ...prev, [projId]: !prev[projId] }));
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 font-sans font-bold">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-zinc-500">Loading Portfolio...</p>
        </div>
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="flex-1 max-w-md w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 shadow-2xl space-y-4">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">Portfolio Not Found</h2>
          <p className="text-xs font-semibold text-zinc-500">The requested profile does not exist or has been removed.</p>
          <Link href="/portfolios">
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-2 rounded-xl">
              Explore All Portfolios
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const pData = profileData.portfolioData || {};
  const ALLOWED_ADMIN_EMAILS = ["abdullahone2006@gmail.com", "admin.saamio@gmail.com"];
  const profileEmail = (profileData.email || "").toLowerCase().trim();
  const visitorEmail = (user?.email || "").toLowerCase().trim();

  const isMasterAdmin = ALLOWED_ADMIN_EMAILS.includes(profileEmail);
  const showFounderTag = profileData.showFounderTag !== false;
  const isOwner = user?.uid === uid;
  const isAdmin = ALLOWED_ADMIN_EMAILS.includes(visitorEmail);
  const portfolioStatus = profileData.portfolioStatus || "draft";
  const isPrivate = profileData.isPrivate ?? pData.isPrivate ?? true;
  const accountStatus = profileData.accountStatus || "active";
  const isAccountRestricted =
    accountStatus === "deactivated" ||
    accountStatus === "deleted" ||
    accountStatus === "reapproval_pending" ||
    accountStatus === "reapproval_rejected" ||
    profileData.isDeactivated ||
    profileData.wasDeletedByAdmin;

  // DEACTIVATED / RESTRICTED ACCOUNT SCREEN FOR VISITORS
  if (isAccountRestricted && !isOwner && !isAdmin) {
    return (
      <div className="flex-1 max-w-md w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-red-300 dark:border-red-900/60 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 w-max mx-auto border border-red-300">
            <UserX className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Profile Unavailable
            </h2>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              This portfolio account is currently deactivated or restricted by Admin.
            </p>
          </div>
          <Link href="/portfolios">
            <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md">
              Explore Talent Directory
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // PAUSED PORTFOLIO SCREEN FOR VISITORS
  if ((portfolioStatus === "paused" || portfolioStatus === "paused_by_creator") && !isOwner && !isAdmin) {
    const rawPhoto = pData.customPhotoURL || profileData.customPhotoURL || profileData.photoURL;
    const activePhoto = formatImageUrl(rawPhoto);
    const isPausedByAdmin = portfolioStatus === "paused";

    return (
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-orange-300 dark:border-orange-900/60 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 w-max mx-auto border border-orange-300">
            <PauseCircle className="w-8 h-8" />
          </div>

          {activePhoto ? (
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-orange-400 shadow-md mx-auto bg-zinc-100">
              <img src={activePhoto} alt={profileData.displayName} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full bg-orange-100 text-orange-600 font-extrabold text-3xl flex items-center justify-center mx-auto border-4 border-orange-400">
              {profileData.displayName?.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {profileData.displayName}
            </h1>
            {isMasterAdmin && (
              <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
            )}

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-full bg-orange-100 text-orange-700 border border-orange-300">
                <AlertCircle className="w-4 h-4" />
                <span>{isPausedByAdmin ? "Paused by Admin" : "Paused by Creator"}</span>
              </span>
            </div>

            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed pt-2">
              {isPausedByAdmin
                ? "This portfolio project has been temporarily paused by the Master Admin and its details are currently hidden from public view."
                : "This portfolio has been temporarily paused by the creator. Check back soon for updates."}
            </p>
          </div>

          <Link href="/portfolios">
            <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md">
              Back to Explore Directory
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Check if owner is explicitly viewing via "View Live Profolio" from dashboard
  const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const isOwnerPreview = searchParams?.get("preview") === "true" || searchParams?.get("owner_preview") === "true";

  // Shared Link Share Handler
  const handleShareProfileLink = () => {
    if (typeof window !== "undefined") {
      const url = window.location.href;
      if (navigator.share) {
        navigator.share({ title: `${profileData.displayName}'s Profolio`, url }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url);
        toast.success("Profile link copied to clipboard! 🔗");
      }
    }
  };

  // 1. PAUSED BY ADMIN / CREATOR LOCKED SCREEN
  if ((portfolioStatus === "paused" || portfolioStatus === "paused_by_creator") && (!isOwner || !isOwnerPreview)) {
    const rawPhoto = pData.customPhotoURL || profileData.customPhotoURL || profileData.photoURL;
    const activePhoto = formatImageUrl(rawPhoto);
    const isByAdmin = portfolioStatus === "paused";

    return (
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-orange-300 dark:border-orange-900/60 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 w-max mx-auto border border-orange-300">
            <PauseCircle className="w-8 h-8" />
          </div>

          {activePhoto ? (
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-orange-400 shadow-md mx-auto bg-zinc-100">
              <img src={activePhoto} alt={profileData.displayName} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full bg-orange-100 text-orange-600 font-extrabold text-3xl flex items-center justify-center mx-auto border-4 border-orange-400">
              {profileData.displayName?.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {profileData.displayName}
            </h1>
            {isMasterAdmin && showFounderTag && (
              <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
            )}

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-full bg-orange-100 text-orange-700 border border-orange-300">
                <PauseCircle className="w-4 h-4 shrink-0" />
                <span>{isByAdmin ? "Paused by Admin" : "Paused by Creator"}</span>
              </span>
            </div>

            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed pt-2">
              {isByAdmin
                ? "This portfolio has been paused by the administrator."
                : "This portfolio has been paused by the creator."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              onClick={handleShareProfileLink}
              className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>Share Profile Link</span>
            </Button>

            <Link href="/portfolios" className="flex-1">
              <Button variant="outline" className="w-full border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3 rounded-2xl">
                Explore Talent Directory
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. REJECTED / NEEDS REVISION LOCKED SCREEN
  if (portfolioStatus === "rejected" && (!isOwner || !isOwnerPreview)) {
    const rawPhoto = pData.customPhotoURL || profileData.customPhotoURL || profileData.photoURL;
    const activePhoto = formatImageUrl(rawPhoto);

    return (
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 w-max mx-auto border border-zinc-300 dark:border-zinc-700">
            <UserX className="w-8 h-8" />
          </div>

          {activePhoto ? (
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-zinc-400 shadow-md mx-auto bg-zinc-100 dark:bg-zinc-800">
              <img src={activePhoto} alt={profileData.displayName} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full bg-zinc-100 text-zinc-600 font-extrabold text-3xl flex items-center justify-center mx-auto border-4 border-zinc-400">
              {profileData.displayName?.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {profileData.displayName}
            </h1>
            {isMasterAdmin && showFounderTag && (
              <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
            )}

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700">
                <UserX className="w-4 h-4 shrink-0" />
                <span>Needs Revision</span>
              </span>
            </div>

            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed pt-2">
              This portfolio needs revision.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              onClick={handleShareProfileLink}
              className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>Share Profile Link</span>
            </Button>

            <Link href="/portfolios" className="flex-1">
              <Button variant="outline" className="w-full border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3 rounded-2xl">
                Explore Talent Directory
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. PENDING APPROVAL LOCKED SCREEN
  if (portfolioStatus === "pending" && (!isOwner || !isOwnerPreview)) {
    const rawPhoto = pData.customPhotoURL || profileData.customPhotoURL || profileData.photoURL;
    const activePhoto = formatImageUrl(rawPhoto);

    return (
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-900/60 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
            <Clock className="w-8 h-8" />
          </div>

          {activePhoto ? (
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-amber-400 shadow-md mx-auto bg-zinc-100 dark:bg-zinc-800">
              <img src={activePhoto} alt={profileData.displayName} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full bg-amber-100 text-amber-600 font-extrabold text-3xl flex items-center justify-center mx-auto border-4 border-amber-400">
              {profileData.displayName?.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {profileData.displayName}
            </h1>
            {isMasterAdmin && showFounderTag && (
              <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
            )}

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-full bg-amber-100 text-amber-700 border border-amber-300">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Pending Admin Approval</span>
              </span>
            </div>

            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed pt-2">
              This portfolio is currently pending admin approval.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              onClick={handleShareProfileLink}
              className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>Share Profile Link</span>
            </Button>

            <Link href="/portfolios" className="flex-1">
              <Button variant="outline" className="w-full border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3 rounded-2xl">
                Explore Talent Directory
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 4. NOT YET SUBMITTED / DRAFT LOCKED SCREEN
  if ((portfolioStatus === "not_submitted" || portfolioStatus === "draft" || !portfolioStatus) && (!isOwner || !isOwnerPreview)) {
    const rawPhoto = pData.customPhotoURL || profileData.customPhotoURL || profileData.photoURL;
    const activePhoto = formatImageUrl(rawPhoto);

    return (
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 w-max mx-auto border border-zinc-300">
            <FileText className="w-8 h-8" />
          </div>

          {activePhoto ? (
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-zinc-400 shadow-md mx-auto bg-zinc-100 dark:bg-zinc-800">
              <img src={activePhoto} alt={profileData.displayName} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full bg-zinc-100 text-zinc-600 font-extrabold text-3xl flex items-center justify-center mx-auto border-4 border-zinc-400">
              {profileData.displayName?.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {profileData.displayName}
            </h1>
            {isMasterAdmin && showFounderTag && (
              <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
            )}

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-full bg-zinc-100 text-zinc-700 border border-zinc-300">
                <FileText className="w-4 h-4 shrink-0" />
                <span>Not Yet Submitted</span>
              </span>
            </div>

            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed pt-2">
              Portfolio not yet submitted.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              onClick={handleShareProfileLink}
              className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Profile Link 🔗</span>
            </Button>

            <Link href="/portfolios" className="flex-1">
              <Button variant="outline" className="w-full border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3 rounded-2xl">
                Explore Talent Directory
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 5. PRIVATE PROFILE LOCKED SCREEN
  if (isPrivate && (!isOwner || !isOwnerPreview)) {
    const rawPhoto = pData.customPhotoURL || profileData.customPhotoURL || profileData.photoURL;
    const activePhoto = formatImageUrl(rawPhoto);

    return (
      <div className="flex-1 max-w-xl w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-900/60 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">
          <div className="p-3.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
            <Lock className="w-8 h-8" />
          </div>

          {activePhoto ? (
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-amber-400 shadow-md mx-auto bg-zinc-100 dark:bg-zinc-800">
              <img src={activePhoto} alt={profileData.displayName} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full bg-amber-100 text-amber-600 font-extrabold text-3xl flex items-center justify-center mx-auto border-4 border-amber-400">
              {profileData.displayName?.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {profileData.displayName}
            </h1>
            {isMasterAdmin && showFounderTag && (
              <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
            )}

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-1.5 rounded-full bg-amber-100 text-amber-700 border border-amber-300">
                <Lock className="w-4 h-4" />
                <span>Private Account 🔒</span>
              </span>
            </div>

            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed pt-2">
              This account is private.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              onClick={handleShareProfileLink}
              className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs py-3 rounded-2xl shadow-md flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Profile Link 🔗</span>
            </Button>

            <Link href="/portfolios" className="flex-1">
              <Button variant="outline" className="w-full border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-3 rounded-2xl">
                Explore Talent Directory
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Extract variables for public rendering
  const name = profileData.displayName || pData.displayName || "Member";
  const headline = pData.isHeadlineVisible !== false ? (pData.headline || "Software Creator & Developer") : "";
  const location = pData.isLocationVisible !== false ? (pData.location || "") : "";
  const bio = pData.isBioVisible !== false ? (pData.bio || profileData.bio || "") : "";
  const rawPhoto = pData.customPhotoURL || profileData.customPhotoURL || profileData.photoURL;
  const activePhoto = formatImageUrl(rawPhoto);

  const availableForWork = pData.availableForWork ?? true;

  const isContactVisible = pData.isContactVisible !== false;
  const email = isContactVisible ? (pData.contactEmail || profileData.email || "") : "";
  const whatsapp = isContactVisible ? (pData.whatsappNumber || "") : "";
  const github = isContactVisible ? (pData.githubUrl || profileData.socialLinks?.github || "") : "";
  const linkedin = isContactVisible ? (pData.linkedinUrl || profileData.socialLinks?.linkedin || "") : "";

  const isResumeVisible = pData.isResumeVisible !== false;
  const resumeRawUrl = isResumeVisible ? (pData.resumeUrl || "") : "";
  const resumeEmbedUrl = formatCertificateEmbedUrl(resumeRawUrl);

  const primarySchoolsList: PrimarySchoolEntry[] = (pData.primarySchools || []).filter((s: any) => s.isVisible !== false);
  const degrees: DegreeEntry[] = (pData.degrees || []).filter((d: any) => d.isVisible !== false);

  const techSkills: string[] = Array.isArray(pData.technicalSkills)
    ? pData.technicalSkills
    : pData.skills && Array.isArray(pData.skills)
    ? pData.skills
    : [];
  const otherSkills: string[] = Array.isArray(pData.otherSkills) ? pData.otherSkills : [];
  const hobbiesList: string[] = pData.hobbies
    ? pData.hobbies.split(",").map((h: string) => h.trim()).filter((h: string) => h.length > 0)
    : [];
  const languages: SpokenLanguageEntry[] = (pData.spokenLanguages || []).filter((l: any) => l.isVisible !== false);

  const experiences: WorkExperienceEntry[] = (pData.experiences || []).filter((e: any) => e.isVisible !== false);
  const projects: CustomProjectEntry[] = (pData.customProjects || []).filter((p: any) => p.isVisible !== false);
  const services: ServiceOfferedEntry[] = (pData.servicesOffered || []).filter((s: any) => s.isVisible !== false);

  const learningCerts: CertificationEntry[] = (pData.learningCertifications || pData.certifications || []).filter((c: any) => c.isVisible !== false);
  const achievementCerts: CertificationEntry[] = (pData.achievementCertifications || []).filter((c: any) => c.isVisible !== false);
  const professionalCerts: CertificationEntry[] = (pData.professionalCertifications || []).filter((c: any) => c.isVisible !== false);

  // Main Section Display Order array
  const mainSectionOrder: string[] = pData.mainSectionOrder || [
    "academic",
    "experience",
    "projects",
    "services",
    "learningCerts",
    "achievementCerts",
    "professionalCerts",
    "skills",
  ];

  // Helper renderer for Certificate Card Boxes
  const renderCertCard = (cert: CertificationEntry, idx: number, badgeColorClass: string) => {
    const certId = cert.id || String(idx);
    const isPreviewOpen = openCertPreviews[certId];
    const embedUrl = cert.certificateImageUrl ? formatCertificateEmbedUrl(cert.certificateImageUrl) : "";

    return (
      <div key={certId} className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3 flex flex-col justify-between overflow-hidden">
        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 leading-snug break-words">{cert.title}</h3>
          <p className={`text-xs font-extrabold ${badgeColorClass}`}>{cert.issuer}</p>
        </div>

        <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {cert.credentialUrl && (
              <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-extrabold text-emerald-600 hover:underline inline-flex items-center gap-1">
                <span>Verify Credential</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            {embedUrl && (
              <Button
                type="button"
                onClick={() => toggleCertPreview(certId)}
                variant="outline"
                size="sm"
                className="text-[11px] font-extrabold border-zinc-300 text-zinc-700 dark:text-zinc-300 rounded-xl px-2.5 py-1 flex items-center gap-1"
              >
                <Eye className="w-3 h-3 text-emerald-500" />
                <span>{isPreviewOpen ? "Hide Certificate" : "Live Certificate Preview"}</span>
              </Button>
            )}
          </div>

          {isPreviewOpen && embedUrl && (
            <div className="w-full h-64 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 relative shadow-inner">
              <iframe src={embedUrl} title={cert.title} className="w-full h-full border-none" loading="lazy" />
            </div>
          )}
        </div>
      </div>
    );
  };

  // Collapsible Section Header Helper for Live Portfolio View
  const renderSectionHeader = (secKey: string, title: string, IconComponent: any, iconColorClass = "text-emerald-500") => {
    const isCollapsed = collapsedSections[secKey] ?? true;

    return (
      <div
        className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 cursor-pointer select-none"
        onClick={() => toggleSectionCollapse(secKey)}
      >
        <h2 className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
          <IconComponent className={`w-5 h-5 ${iconColorClass} shrink-0`} />
          <span>{title}</span>
        </h2>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            toggleSectionCollapse(secKey);
          }}
          className="h-7 sm:h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-extrabold rounded-xl border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0"
        >
          {isCollapsed ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          <span>{isCollapsed ? "Expand +" : "Minimize -"}</span>
        </Button>
      </div>
    );
  };

  // Render Section Component by ID
  const renderSectionById = (sectionId: string) => {
    switch (sectionId) {
      case "academic":
        if (primarySchoolsList.length === 0 && !pData.highSchoolName && !pData.preUniversityName && degrees.length === 0) return null;
        const isAcademicCollapsed = collapsedSections["academic"] ?? true;
        return (
          <motion.div key="academic" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {renderSectionHeader("academic", "Academic Qualifications Timeline & Granular Marks", GraduationCap)}

            {!isAcademicCollapsed && (
              <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-5 sm:before:left-6 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-emerald-500 before:via-teal-500 before:to-emerald-500/20">
                {primarySchoolsList.map((ps, idx) => (
                  <div key={ps.id || idx} className="relative">
                    <div className="absolute left-[-1.85rem] sm:left-[-2.1rem] top-6 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white dark:border-zinc-900 shadow-md z-10" />
                    <div className="bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-zinc-200/80 dark:border-zinc-800 shadow-md ml-4 sm:ml-6 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                            <School className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>{ps.schoolName}</span>
                          </h3>
                          <p className="text-xs font-extrabold text-emerald-600">
                            {ps.category || "Primary School"} ({ps.gradeRange || "Grades 1-5"})
                          </p>
                        </div>
                        {ps.yearsAttended && (
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1 shrink-0">
                            <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{ps.yearsAttended}</span>
                          </span>
                        )}
                      </div>
                      {(ps.city || ps.country) && (
                        <p className="text-xs font-bold text-zinc-500 flex items-center gap-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                          <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{[ps.city, ps.country].filter(Boolean).join(", ")}</span>
                        </p>
                      )}
                    </div>
                  </div>
                ))}

                {/* 10th High School */}
                {pData.highSchoolName && pData.isHighSchoolVisible !== false && (
                  <div className="relative">
                    <div className="absolute left-[-1.85rem] sm:left-[-2.1rem] top-6 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white dark:border-zinc-900 shadow-md z-10" />
                    <div className="bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-zinc-200/80 dark:border-zinc-800 shadow-md ml-4 sm:ml-6 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                            <School className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>{pData.highSchoolName}</span>
                          </h3>
                          <p className="text-xs font-extrabold text-emerald-600">10th Grade High School</p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                          {pData.highSchoolYear && (
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                              <span>{pData.highSchoolYear}</span>
                            </span>
                          )}
                          {pData.grade10Marks && (
                            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300">
                              Marks: {pData.grade10Marks}
                            </span>
                          )}
                        </div>
                      </div>

                      {pData.grade10Subjects && pData.grade10Subjects.length > 0 && (
                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
                          <p className="text-xs font-bold text-zinc-500">Subject-wise Marks Breakdown:</p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {pData.grade10Subjects.map((sub: any, i: number) => (
                              <div key={i} className="p-2 rounded-xl bg-zinc-100/70 dark:bg-zinc-800/70 text-xs flex items-center justify-between">
                                <span className="font-semibold text-zinc-700 dark:text-zinc-300 truncate">{sub.subjectName}</span>
                                <span className="font-bold text-emerald-600 shrink-0">{sub.marksObtained}/{sub.maxMarks}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(pData.highSchoolCity || pData.highSchoolCountry) && (
                        <p className="text-xs font-bold text-zinc-500 flex items-center gap-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                          <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{[pData.highSchoolCity, pData.highSchoolCountry].filter(Boolean).join(", ")}</span>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* 12th Pre-University */}
                {pData.preUniversityName && pData.isPreUniversityVisible !== false && (
                  <div className="relative">
                    <div className="absolute left-[-1.85rem] sm:left-[-2.1rem] top-6 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white dark:border-zinc-900 shadow-md z-10" />
                    <div className="bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-zinc-200/80 dark:border-zinc-800 shadow-md ml-4 sm:ml-6 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                            <School className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>{pData.preUniversityName}</span>
                          </h3>
                          <p className="text-xs font-extrabold text-emerald-600">12th Grade Pre-University / Junior College</p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                          {pData.preUniversityYear && (
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                              <span>{pData.preUniversityYear}</span>
                            </span>
                          )}
                          {pData.grade12Marks && (
                            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300">
                              Marks: {pData.grade12Marks}
                            </span>
                          )}
                        </div>
                      </div>

                      {pData.grade12Subjects && pData.grade12Subjects.length > 0 && (
                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
                          <p className="text-xs font-bold text-zinc-500">Subject-wise Marks Breakdown:</p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {pData.grade12Subjects.map((sub: any, i: number) => (
                              <div key={i} className="p-2 rounded-xl bg-zinc-100/70 dark:bg-zinc-800/70 text-xs flex items-center justify-between">
                                <span className="font-semibold truncate">{sub.subjectName}</span>
                                <span className="font-extrabold text-emerald-600">{sub.marksObtained}/{sub.maxMarks}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(pData.preUniversityCity || pData.preUniversityCountry) && (
                        <p className="text-xs font-bold text-zinc-500 flex items-center gap-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                          <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{[pData.preUniversityCity, pData.preUniversityCountry].filter(Boolean).join(", ")}</span>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* University Degrees */}
                {degrees.map((deg, idx) => (
                  <div key={deg.id || idx} className="relative">
                    <div className="absolute left-[-1.85rem] sm:left-[-2.1rem] top-6 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white dark:border-zinc-900 shadow-md z-10" />
                    <div className="bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-zinc-200/80 dark:border-zinc-800 shadow-md ml-4 sm:ml-6 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2 leading-snug">
                            <Award className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>{deg.degreeName}</span>
                          </h3>
                          {deg.institutionName && (
                            <p className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400 pl-6 leading-relaxed">
                              {deg.institutionName}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                          <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300">
                            {deg.status}
                          </span>
                          {deg.completionYear && (
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                              <span>{deg.completionYear}</span>
                            </span>
                          )}
                          {deg.overallCgpa && (
                            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-amber-100 text-amber-700 border border-amber-300">
                              Overall CGPA: {deg.overallCgpa}
                            </span>
                          )}
                        </div>
                      </div>

                      {deg.semesters && deg.semesters.length > 0 && (
                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
                          <p className="text-xs font-bold text-zinc-500">Semester SGPA Breakdown:</p>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {deg.semesters.map((sem, i) => (
                              <div key={i} className="p-2 rounded-xl bg-zinc-100/70 dark:bg-zinc-800/70 text-xs flex items-center justify-between">
                                <span className="font-semibold truncate">{sem.semesterName}</span>
                                <span className="font-extrabold text-emerald-600">{sem.sgpa}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(deg.city || deg.country) && (
                        <p className="text-xs font-bold text-zinc-500 flex items-center gap-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                          <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{[deg.city, deg.country].filter(Boolean).join(", ")}</span>
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        );

      case "experience":
        if (experiences.length === 0) return null;
        const isExpCollapsed = collapsedSections["experience"] ?? true;
        return (
          <motion.div key="experience" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {renderSectionHeader("experience", "Work Experience Timeline", Briefcase)}

            {!isExpCollapsed && (
              <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-5 sm:before:left-6 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-emerald-500 before:via-teal-500 before:to-emerald-500/20">
                {experiences.map((exp, idx) => (
                  <div key={exp.id || idx} className="relative">
                    <div className="absolute left-[-1.85rem] sm:left-[-2.1rem] top-6 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white dark:border-zinc-900 shadow-md z-10" />

                    <div className="bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-zinc-200/80 dark:border-zinc-800 shadow-md ml-4 sm:ml-6 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                            {exp.roleTitle}
                          </h3>
                          <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                            | {exp.companyName}
                          </p>
                        </div>
                        <span className="text-xs font-bold px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1 shrink-0">
                          <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{exp.duration}</span>
                        </span>
                      </div>

                      {exp.description && (
                        <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed pt-1 border-t border-zinc-100 dark:border-zinc-800 whitespace-pre-line break-words">
                          {exp.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        );

      case "projects":
        if (projects.length === 0) return null;
        const isProjCollapsed = collapsedSections["projects"] ?? true;
        return (
          <motion.div key="projects" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {renderSectionHeader("projects", "Featured Projects & Interactive Previews", Globe)}

            {!isProjCollapsed && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {projects.map((proj, idx) => {
                  const projId = proj.id || String(idx);
                  const isPreviewOpen = openProjectPreviews[projId];

                  return (
                    <div key={projId} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 shadow-xs hover:shadow-md transition-all space-y-4 flex flex-col justify-between overflow-hidden">
                      <div className="space-y-2">
                        <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 break-words">{proj.title}</h3>
                        <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line break-words">{proj.description}</p>

                        {proj.technologies && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {proj.technologies.split(",").map((t, i) => (
                              <span key={i} className="px-2.5 py-0.5 rounded text-[11px] font-extrabold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                                {t.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {proj.liveDemoUrl && (
                        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                          <Button
                            type="button"
                            onClick={() => toggleProjectPreview(projId)}
                            variant="outline"
                            className="w-full text-xs font-extrabold border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-2xl flex items-center justify-between px-4 py-2"
                          >
                            <span className="flex items-center gap-1.5">
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isPreviewOpen ? "Hide Live Website Preview" : "Live Website Interactive Preview"}</span>
                            </span>
                            {isPreviewOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </Button>

                          {isPreviewOpen && (
                            <div className="w-full h-64 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 relative shadow-inner">
                              <iframe src={proj.liveDemoUrl} title={proj.title} className="w-full h-full border-none" loading="lazy" sandbox="allow-scripts allow-same-origin" />
                            </div>
                          )}
                        </div>
                      )}

                      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-3">
                        {proj.githubUrl && (
                          <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 hover:text-emerald-600 inline-flex items-center gap-1">
                            <GithubIcon className="w-3.5 h-3.5" />
                            <span>GitHub</span>
                          </a>
                        )}
                        {proj.liveDemoUrl && (
                          <a href={proj.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-extrabold text-emerald-600 hover:underline inline-flex items-center gap-1">
                            <span>Open Website</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        );

      case "services":
        if (services.length === 0) return null;
        const isSrvCollapsed = collapsedSections["services"] ?? true;
        return (
          <motion.div key="services" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {renderSectionHeader("services", "Services Offered & Pricing", Wrench)}

            {!isSrvCollapsed && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {services.map((srv, idx) => {
                  const isOpen = srv.isOpenToOrders ?? true;
                  const mailSubject = encodeURIComponent(`Inquiry regarding Service: ${srv.title}`);
                  const mailBody = encodeURIComponent(`Hi ${name},\n\nI visited your profile on Profolio and I would like to ask about your service:\n\nService: ${srv.title}\nDescription: ${srv.description}\nRate: ${srv.priceRate || "N/A"}\n\nPlease let me know your process and availability.\n\nBest regards,`);
                  const mailtoUrl = `mailto:${email}?subject=${mailSubject}&body=${mailBody}`;

                  return (
                    <div key={srv.id || idx} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between overflow-hidden">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 break-words">{srv.title}</h3>
                          <div className="flex items-center gap-2 shrink-0">
                            {srv.priceRate && (
                              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300">
                                {srv.priceRate}
                              </span>
                            )}
                            <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${isOpen ? "bg-emerald-50 text-emerald-700 border-emerald-300" : "bg-red-50 text-red-700 border-red-300"}`}>
                              {isOpen ? "Open for Orders 🟢" : "Currently Paused 🔴"}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line break-words">{srv.description}</p>
                      </div>

                      <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                        {isOpen ? (
                          <a href={mailtoUrl}>
                            <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 rounded-2xl flex items-center justify-center gap-2 shadow-xs transition-all">
                              <Mail className="w-3.5 h-3.5" />
                              <span>Ask for Service / Contact Creator</span>
                            </Button>
                          </a>
                        ) : (
                          <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-center text-xs font-bold text-red-600 dark:text-red-400">
                            Not currently accepting orders for this service
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        );

      case "learningCerts":
        if (learningCerts.length === 0) return null;
        const isLearnCollapsed = collapsedSections["learningCerts"] ?? true;
        return (
          <motion.div key="learningCerts" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {renderSectionHeader("learningCerts", "Learning Foundational Certificates & Credentials", BookOpen)}

            {!isLearnCollapsed && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                {learningCerts.map((cert, idx) => renderCertCard(cert, idx, "text-emerald-600"))}
              </div>
            )}
          </motion.div>
        );

      case "achievementCerts":
        if (achievementCerts.length === 0) return null;
        const isAchieveCollapsed = collapsedSections["achievementCerts"] ?? true;
        return (
          <motion.div key="achievementCerts" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {renderSectionHeader("achievementCerts", "Achievements Certificates", Trophy, "text-amber-500")}

            {!isAchieveCollapsed && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                {achievementCerts.map((cert, idx) => renderCertCard(cert, idx, "text-amber-600"))}
              </div>
            )}
          </motion.div>
        );

      case "professionalCerts":
        if (professionalCerts.length === 0) return null;
        const isProCollapsed = collapsedSections["professionalCerts"] ?? true;
        return (
          <motion.div key="professionalCerts" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {renderSectionHeader("professionalCerts", "Professional Certifications", Award, "text-purple-500")}

            {!isProCollapsed && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                {professionalCerts.map((cert, idx) => renderCertCard(cert, idx, "text-purple-600"))}
              </div>
            )}
          </motion.div>
        );

      case "skills":
        if (techSkills.length === 0 && otherSkills.length === 0 && hobbiesList.length === 0 && languages.length === 0) return null;
        const isSkillsCollapsed = collapsedSections["skills"] ?? true;
        return (
          <motion.div key="skills" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            {renderSectionHeader("skills", "Technical Skills, Soft Skills & Hobbies", Code2)}

            {!isSkillsCollapsed && (
              <div className="space-y-6 pt-2">
                {/* Technical Skills Box */}
                {techSkills.length > 0 && (
                  <div className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
                    <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>Technical Skills & Frameworks</span>
                    </h3>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {techSkills.map((skill, idx) => (
                        <span key={idx} className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 shadow-2xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Other Skills Box */}
                {otherSkills.length > 0 && (
                  <div className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
                    <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>Other Soft Skills & Design Capabilities</span>
                    </h3>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {otherSkills.map((skill, idx) => (
                        <span key={idx} className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Hobbies & Personal Interests Box */}
                {hobbiesList.length > 0 && (
                  <div className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
                    <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <Heart className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>Hobbies & Personal Interests</span>
                    </h3>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {hobbiesList.map((hobby, idx) => (
                        <span key={idx} className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          {hobby}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 font-sans font-bold overflow-hidden">
      {/* SECTION 1: Top Hero Profile Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 relative overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {activePhoto ? (
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-emerald-500/80 shadow-md shrink-0 bg-zinc-100 dark:bg-zinc-800">
              <img
                src={activePhoto}
                alt={name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200";
                }}
              />
            </div>
          ) : (
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-emerald-100 dark:bg-emerald-950 border-4 border-emerald-500/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-extrabold text-4xl shadow-md shrink-0">
              {name ? name.charAt(0).toUpperCase() : "U"}
            </div>
          )}

          <div className="space-y-3 flex-1 text-center sm:text-left">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <div>
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight break-words">
                    {name}
                  </h1>
                  {isMasterAdmin && showFounderTag && (
                    <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                  )}
                </div>

                <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-0.5 rounded-full border ${availableForWork ? "bg-emerald-100 text-emerald-700 border-emerald-300" : "bg-red-100 text-red-700 border-red-300"}`}>
                  {availableForWork ? <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> : <UserX className="w-3.5 h-3.5 text-red-500" />}
                  <span>{availableForWork ? "Available for Work Now 🟢" : "Currently Taken / Busy 🔴"}</span>
                </span>
              </div>

              <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 break-words">{headline}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs font-bold text-zinc-500 pt-0.5">
                {location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{location}</span>
                  </span>
                )}
                {email && (
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{email}</span>
                  </span>
                )}
              </div>
            </div>

            {bio && (
              <p className="text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line break-words pt-1">
                {bio}
              </p>
            )}

            {/* Spoken Languages Pills */}
            {languages.length > 0 && (
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-1">
                {languages.map((l, i) => (
                  <span key={i} className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                    {l.languageName} <span className="text-emerald-600">({l.fluency})</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Star Portfolio & Contact Buttons Bar */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {whatsapp && (
              <a href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  <span>Connect on WhatsApp</span>
                </Button>
              </a>
            )}
            {email && (
              <a href={`mailto:${email}`}>
                <Button variant="outline" className="border-zinc-300 text-zinc-900 dark:text-zinc-100 font-extrabold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-500" />
                  <span>Connect on Gmail</span>
                </Button>
              </a>
            )}
            {linkedin && (
              <a href={linkedin} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="border-blue-300 text-blue-600 bg-blue-50/50 font-extrabold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2">
                  <LinkedinIcon className="w-4 h-4" />
                  <span>LinkedIn</span>
                </Button>
              </a>
            )}
            {github && (
              <a href={github} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="border-zinc-300 text-zinc-900 dark:text-zinc-100 font-extrabold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2">
                  <GithubIcon className="w-4 h-4" />
                  <span>GitHub</span>
                </Button>
              </a>
            )}
          </div>

          {/* Interactive Heart Like Leaderboard Button */}
          <Button
            onClick={handleToggleLike}
            disabled={liking}
            variant="outline"
            className={`text-xs font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-all ${
              hasLiked ? "bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-300" : "border-zinc-300 text-zinc-700 dark:text-zinc-300"
            }`}
          >
            <Heart className={`w-4 h-4 ${hasLiked ? "text-rose-500 fill-rose-500" : "text-rose-500"}`} />
            <span>{hasLiked ? "Liked ❤️" : "Like Portfolio ❤️"} ({likesCount})</span>
          </Button>
        </div>
      </motion.div>

      {/* Live Interactive CV / Resume PDF Embed Viewer */}
      {resumeRawUrl && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.08 }} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 shadow-xs space-y-4 overflow-hidden">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-500" />
              <span>Live Interactive CV / Resume Viewer</span>
            </h2>
            <a href={resumeEmbedUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-extrabold text-emerald-600 hover:underline flex items-center gap-1">
              <span>Open Fullscreen</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="w-full h-[520px] rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 relative shadow-inner">
            <iframe src={resumeEmbedUrl} title={`${name}'s CV Resume`} className="w-full h-full border-none" loading="lazy" />
          </div>
        </motion.div>
      )}

      {/* DYNAMIC SECTIONS RENDERED IN CREATOR-SPECIFIED ORDER */}
      {mainSectionOrder.map((sectionId) => renderSectionById(sectionId))}
    </div>
  );
}
