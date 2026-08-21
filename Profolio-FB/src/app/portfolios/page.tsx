"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/firebase";
import { collection, query, getDocs, doc, getDoc } from "firebase/firestore";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { formatImageUrl } from "@/lib/imageUtils";
import { toast } from "react-hot-toast";
import {
  Users,
  Search,
  Star,
  Heart,
  ExternalLink,
  MapPin,
  Sparkles,
  ArrowUpDown,
  Trophy,
  Lock,
  Filter,
  CheckCircle,
  Clock,
  Share2,
  XCircle,
} from "lucide-react";

interface PortfolioItem {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  customPhotoURL?: string;
  role?: string;
  showFounderTag?: boolean;
  isPrivate?: boolean;
  isFeatured?: boolean;
  likesCount?: number;
  portfolioStatus?: string;
  createdAt?: any;
  portfolioData?: {
    customPhotoURL?: string;
    headline?: string;
    location?: string;
    technicalSkills?: string[];
    otherSkills?: string[];
    skills?: string[];
    spokenLanguages?: { languageName: string; fluency: string }[];
    availableForWork?: boolean;
  };
}

interface ExploreSettings {
  exploreTitle: string;
  exploreSubtitle: string;
  searchPlaceholderText: string;
  tabAllCreatorsLabel?: string;
  tabTopCreatorsLabel?: string;
}

export default function ExplorePortfoliosPage() {
  const [creators, setCreators] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Tab State: "all" vs "top10"
  const [activeTab, setActiveTab] = useState<"all" | "top10">("all");

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<"available" | "starred" | "atoz" | "newest">("available");
  const [availabilityFilter, setAvailabilityFilter] = useState<"all" | "available" | "busy">("all");

  // Dynamic Explore CMS State
  const [exploreCms, setExploreCms] = useState<ExploreSettings>({
    exploreTitle: "Explore Software Creators & Animated Portfolios",
    exploreSubtitle: "Discover high-achieving software engineers, designers, and students. Star your favorite portfolios to boost their ranking on the leaderboard!",
    searchPlaceholderText: "Search by name, skill, language, or city...",
  });

  useEffect(() => {
    async function fetchExploreData() {
      try {
        // Fetch Explore CMS Settings
        const exploreSnap = await getDoc(doc(db, "settings", "explore"));
        if (exploreSnap.exists()) {
          setExploreCms((prev) => ({ ...prev, ...exploreSnap.data() }));
        }

        // Fetch All Creators (Exclude Deactivated, Admin-Deleted, or Reapproval-Pending Users)
        const q = query(collection(db, "users"));
        const snap = await getDocs(q);

        const list: PortfolioItem[] = snap.docs
          .filter((d) => {
            const data = d.data();
            const accStatus = data.accountStatus || "active";
            if (
              accStatus === "deactivated" ||
              accStatus === "deleted" ||
              accStatus === "reapproval_pending" ||
              accStatus === "reapproval_rejected" ||
              data.isDeactivated ||
              data.wasDeletedByAdmin
            ) {
              return false;
            }
            return true;
          })
          .map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              displayName: data.displayName || "Creator",
              email: data.email || "",
              photoURL: data.photoURL || undefined,
              customPhotoURL: data.customPhotoURL || undefined,
              role: data.role || "user",
              showFounderTag: data.showFounderTag !== false,
              isPrivate: data.isPrivate ?? data.portfolioData?.isPrivate ?? true,
              isFeatured: data.isFeatured ?? false,
              likesCount: data.likesCount || 0,
              portfolioStatus: data.portfolioStatus || data.portfolioData?.portfolioStatus || "draft",
              createdAt: data.createdAt || null,
              portfolioData: data.portfolioData || {},
            };
          });

        setCreators(list);
      } catch (err) {
        console.error("Error fetching portfolios:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchExploreData();
  }, []);

  // Multi-Field Search & Availability Filtering
  const handleSharePortfolio = (uid: string, name: string) => {
    const url = `${window.location.origin}/portfolio/${uid}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({
        title: `${name}'s Profolio`,
        text: `Check out ${name}'s verified Profolio & Academic Timeline!`,
        url: url,
      }).catch(() => {});
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url);
      toast.success("Portfolio link copied to clipboard 📋!");
    }
  };

  const filteredCreators = creators.filter((c) => {
    const pData = c.portfolioData || {};
    const available = pData.availableForWork ?? true;

    // 1. Availability Filter check
    if (availabilityFilter === "available" && !available) return false;
    if (availabilityFilter === "busy" && available) return false;

    // 2. Search Query check
    const queryStr = searchQuery.toLowerCase().trim();
    if (!queryStr) return true;

    const nameMatch = c.displayName.toLowerCase().includes(queryStr);
    const headlineMatch = (pData.headline || "").toLowerCase().includes(queryStr);
    const locationMatch = (pData.location || "").toLowerCase().includes(queryStr);

    const techSkillsStr = (pData.technicalSkills || pData.skills || []).join(" ").toLowerCase();
    const otherSkillsStr = (pData.otherSkills || []).join(" ").toLowerCase();
    const skillsMatch = techSkillsStr.includes(queryStr) || otherSkillsStr.includes(queryStr);

    const langsStr = (pData.spokenLanguages || []).map((l) => l.languageName).join(" ").toLowerCase();
    const langMatch = langsStr.includes(queryStr);

    return nameMatch || headlineMatch || locationMatch || skillsMatch || langMatch;
  });

  // Sort Tab 1 All Creators (Featured creators pinned to top, then Available for Work 🟢)
  const sortedCreators = [...filteredCreators].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;

    const availA = a.portfolioData?.availableForWork ?? true;
    const availB = b.portfolioData?.availableForWork ?? true;

    if (sortOption === "available") {
      if (availA !== availB) return availA ? -1 : 1;
      return (b.likesCount || 0) - (a.likesCount || 0);
    }

    if (sortOption === "atoz") {
      return a.displayName.localeCompare(b.displayName);
    }

    if (sortOption === "newest") {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    }

    const starDiff = (b.likesCount || 0) - (a.likesCount || 0);
    if (starDiff !== 0) return starDiff;
    return availA === availB ? 0 : availA ? -1 : 1;
  });

  // Tab 2: Top Creators (Ranked dynamically by star count)
  const top10Creators = [...creators]
    .sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0))
    .slice(0, 10);

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 font-sans font-bold">
      {/* Dynamic Explore Header Banner */}
      <div className="space-y-3 text-center sm:text-left border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 text-xs font-extrabold">
          <Users className="w-4 h-4" />
          <span>Profolio Talent Directory</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
          {exploreCms.exploreTitle}
        </h1>
        <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {exploreCms.exploreSubtitle}
        </p>
      </div>

      {/* Tabs & Multi-Field Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 border-b border-zinc-200 dark:border-zinc-800 w-full md:w-auto">
          <button
            onClick={() => setActiveTab("all")}
            className={`pb-3 text-sm font-extrabold transition-all relative flex items-center gap-2 ${
              activeTab === "all"
                ? "text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{exploreCms.tabAllCreatorsLabel || "All Creators"} ({filteredCreators.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("top10")}
            className={`pb-3 text-sm font-extrabold transition-all relative flex items-center gap-2 ${
              activeTab === "top10"
                ? "text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            <span>{exploreCms.tabTopCreatorsLabel || "Top Creators"}</span>
          </button>
        </div>

        {activeTab === "all" && (
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder={exploreCms.searchPlaceholderText}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>

            {/* Availability Filter Dropdown */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-zinc-400 shrink-0" />
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value as any)}
                className="w-full sm:w-auto px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-extrabold text-zinc-800 dark:text-zinc-200"
              >
                <option value="all">All Availability Statuses</option>
                <option value="available">Available for Work 🟢 Only</option>
                <option value="busy">Currently Taken 🔴 Only</option>
              </select>
            </div>

            {/* Sorting Dropdown */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <ArrowUpDown className="w-4 h-4 text-zinc-400 shrink-0" />
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as any)}
                className="w-full sm:w-auto px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-extrabold text-zinc-800 dark:text-zinc-200"
              >
                <option value="available">Sort: Available First 🟢 (Preferred)</option>
                <option value="starred">Sort: Most Liked ❤️</option>
                <option value="atoz">Sort: A to Z (Alphabetical)</option>
                <option value="newest">Sort: Recently Joined</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: All Creators Grid */}
      {activeTab === "all" && (
        <>
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : sortedCreators.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-12 text-center space-y-3">
              <p className="text-lg font-extrabold text-zinc-800 dark:text-zinc-200">
                No creators matched your search or availability filter.
              </p>
              <p className="text-xs font-semibold text-zinc-500">
                Try selecting "All Availability Statuses" or clearing your search input.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedCreators.map((item) => {
                const pData = item.portfolioData || {};
                const photo = formatImageUrl(pData.customPhotoURL || item.customPhotoURL || item.photoURL);
                const ALLOWED_ADMIN_EMAILS = ["abdullahone2006@gmail.com", "admin.saamio@gmail.com"];
                const itemEmail = (item.email || "").toLowerCase().trim();
                const isMasterAdmin = ALLOWED_ADMIN_EMAILS.includes(itemEmail);
                const showFounderTag = item.showFounderTag !== false;
                const isPausedByAdmin = item.portfolioStatus === "paused";
                const isPausedByCreator = item.portfolioStatus === "paused_by_creator";
                const isPending = item.portfolioStatus === "pending";
                const isNotSubmitted = item.portfolioStatus === "not_submitted" || item.portfolioStatus === "draft" || !item.portfolioStatus;
                const isRejected = item.portfolioStatus === "rejected";

                const handleShareCard = () => {
                  if (typeof window !== "undefined") {
                    const url = `${window.location.origin}/portfolio/${item.uid}`;
                    if (navigator.share) {
                      navigator.share({ title: `${item.displayName}'s Profolio`, url }).catch(() => {});
                    } else if (navigator.clipboard) {
                      navigator.clipboard.writeText(url);
                      toast.success("Profile link copied to clipboard! 🔗");
                    }
                  }
                };

                // Card for Admin Paused Portfolios
                if (isPausedByAdmin) {
                  return (
                    <motion.div
                      key={item.uid}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-zinc-900 border border-orange-300 dark:border-orange-900/60 rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between text-center relative"
                    >
                      <div className="space-y-3">
                        <div className="relative w-16 h-16 mx-auto">
                          {photo ? (
                            <img
                              src={photo}
                              alt={item.displayName}
                              className="w-16 h-16 rounded-full border-2 border-orange-500 object-cover mx-auto opacity-90"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-orange-100 text-orange-600 font-extrabold text-xl flex items-center justify-center border-2 border-orange-500 mx-auto">
                              {item.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 p-1 bg-orange-500 text-white rounded-full border-2 border-white dark:border-zinc-900">
                            <Clock className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {item.displayName}
                          </h3>
                          {isMasterAdmin && showFounderTag && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-300 mt-1">
                            <span>Paused by Admin ⏸️</span>
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-zinc-500 italic leading-snug">This portfolio has been paused by the administrator.</p>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <Button onClick={handleShareCard} variant="outline" size="sm" className="flex-1 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </Button>
                        <Link href={`/portfolio/${item.uid}`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full border-orange-300 text-orange-700 dark:text-orange-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Button>
                        </Link>
                      </div>
                    </motion.div>
                  );
                }

                // Card for Creator Paused Portfolios
                if (isPausedByCreator) {
                  return (
                    <motion.div
                      key={item.uid}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-zinc-900 border border-orange-300 dark:border-orange-900/60 rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between text-center relative"
                    >
                      <div className="space-y-3">
                        <div className="relative w-16 h-16 mx-auto">
                          {photo ? (
                            <img src={photo} alt={item.displayName} className="w-16 h-16 rounded-full border-2 border-orange-500 object-cover mx-auto opacity-90" />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-orange-100 text-orange-600 font-extrabold text-xl flex items-center justify-center border-2 border-orange-500 mx-auto">
                              {item.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 p-1 bg-orange-500 text-white rounded-full border-2 border-white dark:border-zinc-900">
                            <Clock className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {item.displayName}
                          </h3>
                          {isMasterAdmin && showFounderTag && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-300 mt-1">
                            <span>Paused by Creator ⏸️</span>
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-zinc-500 italic leading-snug">This portfolio has been paused by the creator.</p>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <Button onClick={handleShareCard} variant="outline" size="sm" className="flex-1 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </Button>
                        <Link href={`/portfolio/${item.uid}`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full border-orange-300 text-orange-700 dark:text-orange-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Button>
                        </Link>
                      </div>
                    </motion.div>
                  );
                }

                // Card for Pending Review Portfolios
                if (isPending) {
                  return (
                    <motion.div
                      key={item.uid}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-900/60 rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between text-center relative"
                    >
                      <div className="space-y-3">
                        <div className="relative w-16 h-16 mx-auto">
                          {photo ? (
                            <img src={photo} alt={item.displayName} className="w-16 h-16 rounded-full border-2 border-amber-500 object-cover mx-auto opacity-80" />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 font-extrabold text-xl flex items-center justify-center border-2 border-amber-500 mx-auto">
                              {item.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 p-1 bg-amber-500 text-white rounded-full border-2 border-white dark:border-zinc-900">
                            <Clock className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {item.displayName}
                          </h3>
                          {isMasterAdmin && showFounderTag && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 mt-1">
                            <span>Pending Review ⏳</span>
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-zinc-500 italic leading-snug">This portfolio is currently pending admin approval.</p>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <Button onClick={handleShareCard} variant="outline" size="sm" className="flex-1 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </Button>
                        <Link href={`/portfolio/${item.uid}`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full border-amber-300 text-amber-700 dark:text-amber-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Button>
                        </Link>
                      </div>
                    </motion.div>
                  );
                }

                // Card for Not Yet Submitted Portfolios
                if (isNotSubmitted) {
                  return (
                    <motion.div
                      key={item.uid}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between text-center relative"
                    >
                      <div className="space-y-3">
                        <div className="relative w-16 h-16 mx-auto">
                          {photo ? (
                            <img src={photo} alt={item.displayName} className="w-16 h-16 rounded-full border-2 border-zinc-400 object-cover mx-auto opacity-75" />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-zinc-100 text-zinc-600 font-extrabold text-xl flex items-center justify-center border-2 border-zinc-400 mx-auto">
                              {item.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 p-1 bg-zinc-600 text-white rounded-full border-2 border-white dark:border-zinc-900">
                            <Lock className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {item.displayName}
                          </h3>
                          {isMasterAdmin && showFounderTag && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700 mt-1">
                            <span>Not Yet Submitted</span>
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-zinc-500 italic leading-snug">Portfolio not yet submitted.</p>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <Button onClick={handleShareCard} variant="outline" size="sm" className="flex-1 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </Button>
                        <Link href={`/portfolio/${item.uid}`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Button>
                        </Link>
                      </div>
                    </motion.div>
                  );
                }

                // Card for Rejected Portfolios
                if (isRejected) {
                  return (
                    <motion.div
                      key={item.uid}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between text-center relative"
                    >
                      <div className="space-y-3">
                        <div className="relative w-16 h-16 mx-auto">
                          {photo ? (
                            <img src={photo} alt={item.displayName} className="w-16 h-16 rounded-full border-2 border-zinc-400 object-cover mx-auto opacity-75" />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-zinc-100 text-zinc-600 font-extrabold text-xl flex items-center justify-center border-2 border-zinc-400 mx-auto">
                              {item.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 p-1 bg-zinc-600 text-white rounded-full border-2 border-white dark:border-zinc-900">
                            <XCircle className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {item.displayName}
                          </h3>
                          {isMasterAdmin && showFounderTag && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700 mt-1">
                            <span>Needs Revision</span>
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-zinc-500 italic leading-snug">This portfolio needs revision.</p>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <Button onClick={handleShareCard} variant="outline" size="sm" className="flex-1 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </Button>
                        <Link href={`/portfolio/${item.uid}`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Button>
                        </Link>
                      </div>
                    </motion.div>
                  );
                }

                // Locked Card for Private Profiles
                if (item.isPrivate) {
                  return (
                    <motion.div
                      key={item.uid}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-900/60 rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between text-center relative"
                    >
                      <div className="space-y-3">
                        <div className="relative w-16 h-16 mx-auto">
                          {photo ? (
                            <img src={photo} alt={item.displayName} className="w-16 h-16 rounded-full border-2 border-amber-500 object-cover mx-auto opacity-80" />
                          ) : (
                            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 font-extrabold text-xl flex items-center justify-center border-2 border-amber-500 mx-auto">
                              {item.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="absolute -bottom-1 -right-1 p-1 bg-amber-500 text-white rounded-full border-2 border-white dark:border-zinc-900">
                            <Lock className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {item.displayName}
                          </h3>
                          {isMasterAdmin && showFounderTag && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 mt-1">
                            <span>Private Account 🔒</span>
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-zinc-500 italic leading-snug">This account is private.</p>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <Button onClick={handleShareCard} variant="outline" size="sm" className="flex-1 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </Button>
                        <Link href={`/portfolio/${item.uid}`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full border-amber-300 text-amber-700 dark:text-amber-300 font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Button>
                        </Link>
                      </div>
                    </motion.div>
                  );
                }

                // Public Profile Card
                const headline = pData.headline || "Software Engineer & Creator";
                const location = pData.location;
                const skills = (pData.technicalSkills || pData.skills || []).slice(0, 3);
                const available = pData.availableForWork ?? true;

                return (
                  <motion.div
                    key={item.uid}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`bg-white dark:bg-zinc-900 border rounded-3xl p-6 shadow-xs hover:shadow-lg transition-all space-y-4 flex flex-col justify-between group relative ${
                      item.isFeatured ? "border-amber-400/80 dark:border-amber-600/80 ring-1 ring-amber-400/50" : "border-zinc-200/80 dark:border-zinc-800/80"
                    }`}
                  >
                    {item.isFeatured && (
                      <div className="absolute top-3 right-3 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        <span>Featured</span>
                      </div>
                    )}

                    <div className="space-y-3">
                      <div className="flex items-center gap-3.5">
                        {photo ? (
                          <img
                            src={photo}
                            alt={item.displayName}
                            className="w-14 h-14 rounded-full border-2 border-emerald-500 object-cover shrink-0 group-hover:scale-105 transition-transform"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              const driveId = (pData.customPhotoURL || item.customPhotoURL)?.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1];
                              if (driveId) target.src = `https://drive.google.com/thumbnail?id=${driveId}&sz=w1000`;
                            }}
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 font-extrabold text-xl flex items-center justify-center border-2 border-emerald-500 shrink-0">
                            {item.displayName.charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {item.displayName}
                          </h3>
                          {isMasterAdmin && showFounderTag && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-extrabold truncate">
                            {headline}
                          </p>

                          {location && (
                            <p className="text-[11px] font-bold text-zinc-400 flex items-center gap-1 pt-0.5 truncate">
                              <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
                              <span>{location}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                          <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                          <span>{item.likesCount || 0} Likes</span>
                        </span>

                        <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${available ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-600 border-red-200"}`}>
                          {available ? "Available 🟢" : "Busy 🔴"}
                        </span>
                      </div>

                      {skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {skills.map((s, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Link href={`/portfolio/${item.uid}`} className="flex-1">
                        <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 rounded-2xl flex items-center justify-center gap-1.5 shadow-xs">
                          <span>View Live Profolio</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      </Link>

                      {!item.isPrivate && (
                        <Button
                          type="button"
                          onClick={() => handleSharePortfolio(item.uid, item.displayName)}
                          variant="outline"
                          className="px-3.5 py-2.5 rounded-2xl border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-extrabold text-xs flex items-center justify-center gap-1 shrink-0"
                          title="Share Portfolio"
                        >
                          <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Share</span>
                        </Button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: Top Creators Leaderboard */}
      {activeTab === "top10" && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div className="p-3 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 border border-amber-300">
              <Trophy className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                Top Creators Leaderboard
              </h2>
              <p className="text-xs font-semibold text-zinc-500">
                Creators ranked strictly by highest total star/like counts across Profolio.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-full overflow-hidden">
            {top10Creators.map((item, index) => {
              const pData = item.portfolioData || {};
              const photo = formatImageUrl(pData.customPhotoURL || item.customPhotoURL || item.photoURL);
              const ALLOWED_ADMIN_EMAILS = ["abdullahone2006@gmail.com", "admin.saamio@gmail.com"];
              const itemEmail = (item.email || "").toLowerCase().trim();
              const isMasterAdmin = ALLOWED_ADMIN_EMAILS.includes(itemEmail);
              const showFounderTag = item.showFounderTag !== false;

              return (
                <div
                  key={item.uid}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-5 flex flex-col justify-between gap-4 shadow-xs max-w-full overflow-hidden"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                      index === 0
                        ? "bg-amber-400 text-zinc-950 shadow-sm"
                        : index === 1
                        ? "bg-slate-300 text-zinc-900 shadow-sm"
                        : index === 2
                        ? "bg-amber-700 text-white shadow-sm"
                        : "bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                    }`}>
                      #{index + 1}
                    </span>

                    {photo ? (
                      <img
                        src={photo}
                        alt={item.displayName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 shrink-0"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          const driveId = (pData.customPhotoURL || item.customPhotoURL)?.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1];
                          if (driveId) target.src = `https://drive.google.com/thumbnail?id=${driveId}&sz=w1000`;
                        }}
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 font-extrabold text-lg flex items-center justify-center shrink-0">
                        {item.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                        {item.displayName}
                      </h3>
                      {isMasterAdmin && showFounderTag && (
                        <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                      )}
                      <p className="text-xs text-emerald-600 font-extrabold truncate">
                        {pData.headline || "Software Creator"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 shrink-0">
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                      <span>{item.likesCount || 0} Likes ❤️</span>
                    </span>

                    <Link href={`/portfolio/${item.uid}`} className="shrink-0">
                      <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2 rounded-xl">
                        View Profolio
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
