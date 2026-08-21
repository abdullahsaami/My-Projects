"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { db, signInWithGoogle } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  ArrowRight,
  Briefcase,
  GraduationCap,
  Globe,
  Users,
  Clock,
  XCircle,
  X as CloseIcon,
  LogIn,
  Eye,
  Zap,
} from "lucide-react";

interface HomepageSettings {
  heroTitle: string;
  heroSubtitle: string;
  featureCard1Title: string;
  featureCard1Desc: string;
  featureCard2Title: string;
  featureCard2Desc: string;
  featureCard3Title: string;
  featureCard3Desc: string;
  ctaButtonText?: string;
  btn1Text?: string;
  btn2Text?: string;
}

interface GuestModalSettings {
  guestModalTitle?: string;
  guestModalBody?: string;
  googleButtonText?: string;
  guestButtonText?: string;
}

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();

  // Dynamic Homepage CMS Text State
  const [cmsText, setCmsText] = useState<HomepageSettings>({
    heroTitle: "Showcase Your Full Potential with Profolio",
    heroSubtitle: "Build a high-impact, interactive CV featuring your work timeline, verified academic qualifications across global locations, project repositories, and credential certifications.",
    featureCard1Title: "Work Experience Timeline",
    featureCard1Desc: "Showcase your career trajectory with animated company roles, duration, key technical accomplishments, and leadership impact.",
    featureCard2Title: "Academic Qualifications",
    featureCard2Desc: "Highlight your educational trajectory with verified primary schools, high school distinctions, pre-university achievements, university degrees, GPA scores, and global institution locations.",
    featureCard3Title: "Featured Projects Grid",
    featureCard3Desc: "Display your standout code repositories, full-stack applications, and live web deployments with direct GitHub links and live website interactive previews.",
    btn1Text: "Build Your Portfolio",
    btn2Text: "Explore Talent Directory",
  });

  // Dynamic Guest Modal Settings
  const [guestCms, setGuestCms] = useState<GuestModalSettings>({
    guestModalTitle: "Profolio.",
    guestModalBody: "Build your verified interactive portfolio, academic timeline, and professional credentials.",
    googleButtonText: "Login with Google",
    guestButtonText: "Continue as Guest",
  });

  // Guest Mode State
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [manualLoginModal, setManualLoginModal] = useState<boolean>(false);

  // User Notification & Auth Event Modals State
  const [userPortfolioStatus, setUserPortfolioStatus] = useState<string | null>(null);
  const [userRejectionReason, setUserRejectionReason] = useState<string | null>(null);
  const [dismissNotification, setDismissNotification] = useState<boolean>(false);
  const [authNoticeType, setAuthNoticeType] = useState<"new_user" | "returning_user" | null>(null);

  const [guestDismissed, setGuestDismissed] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedGuest = sessionStorage.getItem("profolio_guest_mode");
      if (storedGuest === "true") setIsGuest(true);

      const storedDismissed = sessionStorage.getItem("profolio_guest_dismissed");
      if (storedDismissed === "true") setGuestDismissed(true);

      const loginEvent = sessionStorage.getItem("profolio_login_event");
      if (loginEvent === "new_user") {
        setAuthNoticeType("new_user");
        sessionStorage.removeItem("profolio_login_event");
      } else {
        setAuthNoticeType(null);
      }
    }
  }, [user]);

  // Fetch Homepage & Guest CMS Settings & User Status
  useEffect(() => {
    async function fetchCmsAndUserStatus() {
      try {
        const cmsSnap = await getDoc(doc(db, "settings", "homepage"));
        if (cmsSnap.exists()) {
          setCmsText((prev) => ({ ...prev, ...cmsSnap.data() }));
        }

        const guestSnap = await getDoc(doc(db, "settings", "guest_modal"));
        if (guestSnap.exists()) {
          setGuestCms((prev) => ({ ...prev, ...guestSnap.data() }));
        }

        if (user) {
          const userSnap = await getDoc(doc(db, "users", user.uid));
          if (userSnap.exists()) {
            const status = userSnap.data().portfolioStatus;
            const reason = userSnap.data().rejectionReason;
            if (status === "pending" || status === "rejected") {
              setUserPortfolioStatus(status);
              setUserRejectionReason(reason || "Your portfolio needs revision.");
            }
          }
        }
      } catch (err) {
        console.error("Error fetching homepage settings:", err);
      }
    }
    fetchCmsAndUserStatus();
  }, [user]);

  const handleContinueAsGuest = () => {
    setIsGuest(true);
    setGuestDismissed(true);
    setManualLoginModal(false);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("profolio_guest_mode", "true");
      sessionStorage.setItem("profolio_guest_dismissed", "true");
    }
  };

  const handleBuildPortfolioClick = (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault();
      setManualLoginModal(true);
    }
  };

  const showEntryModal = (!authLoading && !user && !isGuest && !guestDismissed) || manualLoginModal;

  return (
    <div className="flex-1 flex flex-col w-full space-y-16 pb-16 relative font-sans font-bold">
      {/* New User Welcome & 3-Step Quick-Start Guide Pop-Up */}
      {authNoticeType === "new_user" && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white dark:bg-zinc-900 border border-emerald-500/40 rounded-3xl max-w-lg w-full p-6 sm:p-8 text-center space-y-6 shadow-2xl relative"
          >
            <button
              onClick={() => setAuthNoticeType(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
            <div className="p-3.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 w-max mx-auto border border-emerald-300">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                Account Created Successfully! 🎉
              </h2>
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                You have been signed in to Profolio.
              </p>
            </div>

            {/* 3-Step Quick Start Guide */}
            <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 text-left space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <h4 className="font-extrabold text-zinc-900 dark:text-zinc-100">Build Your CV/Resume</h4>
                  <p className="text-[11px] text-zinc-500 font-semibold">Fill out your education, work experience, and projects in your Profile.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <h4 className="font-extrabold text-zinc-900 dark:text-zinc-100">Set Your Visibility</h4>
                  <p className="text-[11px] text-zinc-500 font-semibold">Choose which items to show or keep private using visibility toggles.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  3
                </div>
                <div>
                  <h4 className="font-extrabold text-zinc-900 dark:text-zinc-100">Submit for Review</h4>
                  <p className="text-[11px] text-zinc-500 font-semibold">Tick the declaration statement and submit your portfolio to go live!</p>
                </div>
              </div>
            </div>

            <Link href="/dashboard">
              <Button
                onClick={() => setAuthNoticeType(null)}
                className="w-full h-auto min-h-[44px] bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-sm py-3 px-4 rounded-2xl shadow-md flex items-center justify-center gap-2 whitespace-normal text-center leading-snug break-words"
              >
                <span className="break-words">Got It, Let's Start! Build Portfolio Now</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Button>
            </Link>
          </motion.div>
        </div>
      )}

      {/* Returning User Sign-In Notice Pop-Up */}
      {authNoticeType === "returning_user" && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-zinc-900 border border-emerald-500/40 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl relative"
          >
            <div className="p-3.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 w-max mx-auto border border-emerald-300">
              <Zap className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                Welcome Back! 👋
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                You have been signed in.
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <Button
                onClick={() => setAuthNoticeType(null)}
                className="w-full h-auto min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 px-4 rounded-2xl shadow-md whitespace-normal text-center leading-snug break-words"
              >
                Continue to Profolio
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* 1. Entry Screen Modal (Google Sign-In vs. Continue as Guest) */}
      {showEntryModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-8 text-center space-y-6 shadow-2xl relative"
          >
            <button
              onClick={handleContinueAsGuest}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
              title="Close modal & continue as guest"
            >
              <CloseIcon className="w-5 h-5" />
            </button>

            <div className="space-y-2">
              <div className="flex items-center justify-center gap-0.5 text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
                <span>{guestCms.guestModalTitle || "Profolio"}</span>
                <span className="text-emerald-500 font-extrabold text-4xl leading-none">.</span>
              </div>
              <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                The Premier Animated Developer Portfolio Platform
              </p>
            </div>

            <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {guestCms.guestModalBody || "Build your verified interactive portfolio, academic timeline, and professional credentials."}
            </p>

            <div className="space-y-3 pt-2">
              <Button
                onClick={signInWithGoogle}
                className="w-full h-auto min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-3 px-4 rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all hover:scale-[1.02] whitespace-normal text-center leading-snug break-words"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span className="break-words">{guestCms.googleButtonText || "Login with Google"}</span>
              </Button>

              <Button
                variant="outline"
                onClick={handleContinueAsGuest}
                className="w-full h-auto min-h-[44px] border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-extrabold text-sm py-3 px-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all whitespace-normal text-center leading-snug break-words"
              >
                <Eye className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="break-words">{guestCms.guestButtonText || "Continue as Guest"}</span>
              </Button>
            </div>

            <p className="text-[11px] font-semibold text-zinc-400 pt-1">
              Guest mode allows read-only browsing of portfolios and directory.
            </p>
          </motion.div>
        </div>
      )}

      {/* 2. Homepage Pop-Up Notification Modal for Pending or Rejected Status */}
      {user && userPortfolioStatus && !dismissNotification && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative"
          >
            <button
              onClick={() => setDismissNotification(true)}
              className="absolute top-4 right-4 p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
            >
              <CloseIcon className="w-5 h-5" />
            </button>

            {userPortfolioStatus === "pending" && (
              <div className="space-y-3 text-center">
                <div className="p-3 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 w-max mx-auto border border-amber-300 dark:border-amber-800">
                  <Clock className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                  Portfolio Review Pending
                </h3>
                <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Your portfolio has been submitted to the Admin and is currently pending review.
                </p>
              </div>
            )}

            {userPortfolioStatus === "rejected" && (
              <div className="space-y-3 text-center">
                <div className="p-3 rounded-full bg-red-100 dark:bg-red-950/80 text-red-600 dark:text-red-400 w-max mx-auto border border-red-300 dark:border-red-800">
                  <XCircle className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                  Portfolio Needs Revision
                </h3>
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  <span className="font-bold block mb-1">Admin Note:</span>
                  {userRejectionReason}
                </div>
                <Link href="/dashboard" onClick={() => setDismissNotification(true)}>
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 rounded-xl">
                    Go to Profile Builder
                  </Button>
                </Link>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* Dynamic Simple Main Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 lg:pt-24 lg:pb-28 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-gradient-to-b from-emerald-500/10 via-transparent to-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-extrabold shadow-xs"
          >
            <Zap className="w-4 h-4 fill-emerald-500 text-emerald-500" />
            <span>The Premier Animated Developer Portfolio Platform</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight max-w-5xl mx-auto leading-tight"
          >
            {cmsText.heroTitle}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-base sm:text-xl text-zinc-600 dark:text-zinc-300 max-w-3xl mx-auto leading-relaxed font-bold"
          >
            {cmsText.heroSubtitle}
          </motion.p>

          {/* TWO MAIN OPTIONS ONLY */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-wrap items-center justify-center gap-4 pt-4"
          >
            {user ? (
              <Link href="/dashboard">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm px-8 py-4 rounded-2xl shadow-xl hover:shadow-emerald-500/25 transition-all flex items-center gap-2 hover:scale-[1.02]">
                  <span>{cmsText.btn1Text || cmsText.ctaButtonText || "Build Your Portfolio 🚀"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            ) : (
              <Button
                onClick={handleBuildPortfolioClick}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm px-8 py-4 rounded-2xl shadow-xl hover:shadow-emerald-500/25 transition-all flex items-center gap-2 hover:scale-[1.02]"
              >
                <span>{cmsText.btn1Text || cmsText.ctaButtonText || "Build Your Portfolio 🚀"}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            )}

            <Link href="/portfolios">
              <Button
                variant="outline"
                className="border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-extrabold text-sm px-8 py-4 rounded-2xl flex items-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
              >
                <Users className="w-4 h-4 text-emerald-500" />
                <span>{cmsText.btn2Text || "Explore Talent Directory 🌐"}</span>
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Dynamic Core Platform Features Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-zinc-50">
            Engineered for High-Achieving Creators
          </h2>
          <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">
            Everything you need to present your professional story with precision and aesthetic perfection.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-8 space-y-4 shadow-xs hover:shadow-lg hover:border-emerald-500/50 transition-all group">
            <div className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 w-max border border-emerald-300 dark:border-emerald-800 group-hover:scale-110 transition-transform">
              <Briefcase className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {cmsText.featureCard1Title}
            </h3>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {cmsText.featureCard1Desc}
            </p>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-8 space-y-4 shadow-xs hover:shadow-lg hover:border-emerald-500/50 transition-all group">
            <div className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 w-max border border-emerald-300 dark:border-emerald-800 group-hover:scale-110 transition-transform">
              <GraduationCap className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {cmsText.featureCard2Title}
            </h3>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {cmsText.featureCard2Desc}
            </p>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-8 space-y-4 shadow-xs hover:shadow-lg hover:border-emerald-500/50 transition-all group">
            <div className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 w-max border border-emerald-300 dark:border-emerald-800 group-hover:scale-110 transition-transform">
              <Globe className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {cmsText.featureCard3Title}
            </h3>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {cmsText.featureCard3Desc}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
