"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  setDoc,
  deleteDoc,
  deleteField,
  serverTimestamp,
} from "firebase/firestore";
import { PortfolioCMS } from "@/components/PortfolioCMS";
import {
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Shield,
  Trash2,
  Lock,
  Eye,
  EyeOff,
  Star,
  Heart,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Edit3,
  Save,
  HelpCircle,
  FileText,
  MessageSquare,
  AlertTriangle,
  Pin,
  Layers,
  Filter,
  Check,
  UserPlus,
  RefreshCcw,
  BookOpen,
  Layout,
  Globe,
  Mail,
  User,
  UserX,
  Download,
  RefreshCw,
  UserCheck,
  Calendar,
  Briefcase,
  PauseCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";
import Link from "next/link";
import { formatImageUrl } from "@/lib/imageUtils";

import { motion, AnimatePresence } from "framer-motion";

interface UserAdminRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  customPhotoURL?: string;
  role?: string;
  accountStatus?: string;
  isDeactivated?: boolean;
  wasDeletedByAdmin?: boolean;
  isPrivate?: boolean;
  isFeatured?: boolean;
  likesCount?: number;
  portfolioStatus?: "draft" | "pending" | "approved" | "rejected" | "paused" | "paused_by_creator" | string;
  requestedUnpause?: boolean;
  unpauseMessage?: string;
  requestUnpauseMessage?: string;
  rejectionReason?: string;
  submittedAt?: any;
  createdAt?: any;
  portfolioData?: any;
}

interface HomepageSettings {
  heroTitle: string;
  heroSubtitle: string;
  featureCard1Title: string;
  featureCard1Desc: string;
  featureCard2Title: string;
  featureCard2Desc: string;
  featureCard3Title: string;
  featureCard3Desc: string;
  ctaButtonText: string;
  btn1Text?: string;
  btn2Text?: string;
  heroCreatorDisplayMode?: "featured" | "active" | "all";
}

interface ExploreSettings {
  exploreTitle: string;
  exploreSubtitle: string;
  searchPlaceholderText: string;
  tabAllCreatorsLabel?: string;
  tabTopCreatorsLabel?: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

interface AboutSettings {
  heroTitle: string;
  heroSubtitle: string;
  overviewTitle: string;
  overviewText: string;
  faqs: FaqItem[];
}

interface ContactSettings {
  contactTitle: string;
  contactSubtitle: string;
  contactInstructions: string;
  subjectPlaceholder: string;
  directEmailNotice: string;
  recipientEmail?: string;
}

interface BuilderSettings {
  declarationText: string;
  builderHeaderTitle?: string;
  personalSectionTitle: string;
  academicSectionTitle: string;
  skillsSectionTitle: string;
  servicesSectionTitle: string;
  experienceSectionTitle: string;
  projectsSectionTitle: string;
  certificatesSectionTitle: string;
  learningCertsTitle: string;
  achievementCertsTitle: string;
  professionalCertsTitle: string;
  savedPostsTabTitle?: string;
  profileTabPortfolioLabel?: string;
}

interface GuestModalSettings {
  guestModalTitle: string;
  guestModalBody: string;
  googleButtonText: string;
  guestButtonText: string;
}

interface HeaderFooterSettings {
  logoText: string;
  logoTagline: string;
  copyrightNotice: string;
  developerCredits: string;
  developerCreditsUrl: string;
  footerLinksText: string;
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  // Top-Level Admin Navigation Tabs: "users_and_approvals" vs "cms"
  const [mainAdminTab, setMainAdminTab] = useState<"users_and_approvals" | "cms">("users_and_approvals");

  const [activeTab, setActiveTab] = useState<
    "approvals" | "users" | "member_portfolios" | "reapproval" | "cms" | "explore_cms" | "about_cms" | "contact_cms" | "builder_cms" | "guest_cms" | "header_footer_cms"
  >("users");

  const [usersList, setUsersList] = useState<UserAdminRecord[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Admin Master View Modal & Deactivate User Modal State
  const [masterViewUser, setMasterViewUser] = useState<UserAdminRecord | null>(null);
  const [deactivateModalUser, setDeactivateModalUser] = useState<UserAdminRecord | null>(null);

  // Privacy Toggle Confirmation Modal State
  const [privacyModalUser, setPrivacyModalUser] = useState<UserAdminRecord | null>(null);

  // Rejection Modal State
  const [rejectingUid, setRejectingUid] = useState<string | null>(null);
  const [rejectionReasonText, setRejectionReasonText] = useState("");

  // Delete Options Modal State
  const [deletingUser, setDeletingUser] = useState<UserAdminRecord | null>(null);

  // Homepage CMS Settings State
  const [cmsSettings, setCmsSettings] = useState<HomepageSettings>({
    heroTitle: "Showcase Your Full Potential with Profolio",
    heroSubtitle: "Build a high-impact, interactive CV featuring your work timeline, verified academic qualifications, project repositories, and credential certifications.",
    featureCard1Title: "Work Experience Timeline",
    featureCard1Desc: "Showcase your career trajectory with animated company roles, duration, key technical accomplishments, and leadership impact.",
    featureCard2Title: "Academic Qualifications",
    featureCard2Desc: "Highlight your educational trajectory with verified primary schools, high school distinctions, pre-university achievements, university degrees, GPA scores, and global institution locations.",
    featureCard3Title: "Featured Projects Grid",
    featureCard3Desc: "Display your standout code repositories, full-stack applications, and live web deployments with direct GitHub links and live website interactive previews.",
    ctaButtonText: "Build Your Portfolio 🚀",
    btn1Text: "Build Your Portfolio 🚀",
    btn2Text: "Explore Talent Directory 🌐",
  });
  const [savingCms, setSavingCms] = useState(false);

  // Explore CMS Settings State
  const [exploreSettings, setExploreSettings] = useState<ExploreSettings>({
    exploreTitle: "Explore Software Creators & Animated Portfolios",
    exploreSubtitle: "Discover high-achieving software engineers, designers, and students. Like your favorite portfolios to boost their ranking on the leaderboard!",
    searchPlaceholderText: "Search by name, skill, language, or city...",
    tabAllCreatorsLabel: "All Creators",
    tabTopCreatorsLabel: "Top Creators",
  });
  const [savingExploreCms, setSavingExploreCms] = useState(false);

  // About Page CMS Settings State
  const [aboutSettings, setAboutSettings] = useState<AboutSettings>({
    heroTitle: "Everything You Need to Know About Profolio",
    heroSubtitle: "Discover the ultimate platform for building interactive portfolios, generating professional CVs, and showcasing creative talent.",
    overviewTitle: "Crafted for Excellence & Professional Discovery",
    overviewText: "Profolio empowers professionals, developers, and creators to stand out in the digital landscape. From real-time website previews to verified academic credentials, Profolio bridges the gap between talent and opportunity.",
    faqs: [
      {
        question: "What is Profolio and how does it work?",
        answer: "Profolio is an all-in-one interactive portfolio builder, dynamic CV generator, and talent discovery platform. It allows developers, designers, and creators to build live responsive portfolios with embedded website previews, customizable academic/work timelines, services offered, and verified certificates."
      },
      {
        question: "Is Profolio free to use for creators?",
        answer: "Yes! Profolio is 100% free for creators to register, build their interactive portfolio, generate dynamic CVs, and showcase their projects to clients and employers worldwide."
      },
      {
        question: "How do I get direct Google Drive image links for my profile photo and project thumbnails?",
        answer: "You can easily convert any Google Drive share link into a direct CDN image link using our built-in automatic formatter or by following our step-by-step guide. Click the 'Google Drive Link Guide 📖' button for the complete visual walkthrough."
      },
      {
        question: "How do Live Website Interactive Previews work?",
        answer: "When adding projects to your Profolio, simply include your live website URL (e.g. Vercel, Netlify, Github Pages, Custom Domain). Visitors on your live portfolio can interact with your website right inside a live preview window without leaving your profile!"
      },
      {
        question: "What does 'Pending Review', 'Paused by Admin', or 'Paused by Creator' status mean?",
        answer: "New submissions undergo Admin review to ensure quality and security. Once approved, your portfolio goes live. If you pause your portfolio, it displays 'Paused by Creator' in Explore. If an Admin pauses it, you can request an unpause anytime directly from your profile dashboard!"
      },
      {
        question: "How do clients or employers contact me for services?",
        answer: "Clients browsing your portfolio can view your listed services, rates, and availability. Clicking 'Ask for Service' or 'Contact Creator' opens a pre-formatted direct email inquiry tailored to your listed service."
      },
      {
        question: "How does the Liked Portfolios sync and Talent Directory Leaderboard work?",
        answer: "When authenticated users like creator profiles in the Explore directory or on public profiles, those cards are saved in real-time under their 'Liked Portfolios' tab. Total likes boost creator rankings on the Talent Directory leaderboard."
      },
      {
        question: "Can I filter creators by location or skills in the Explore Directory?",
        answer: "Yes! The Explore Talent Directory features real-time search filters for location (city/country), role titles, technical skills, and submission categories."
      },
      {
        question: "How do I edit or reorder sections on my live portfolio?",
        answer: "In your Profile Builder CMS, use the 'Rearrange Main Portfolio Sections Display Order' widget to drag and drop or reorder sections like Experience, Projects, Services, Certifications, and Skills. Every section also includes +/- collapse toggles for clean viewing."
      },
      {
        question: "How do I set my account to Private or Public?",
        answer: "In your profile settings, you can toggle your account privacy status between Public 🌐 (visible in directory and search) and Private 🔒 (accessible only via direct link or pin)."
      },
      {
        question: "What happens if my account is deactivated by an Admin?",
        answer: "If an account is temporarily deactivated, logging in displays a warning notice screen with a 1-click 'Submit Re-registration Request' button to notify the Admin to review and restore your access."
      },
      {
        question: "Can I download a PDF or print version of my Profolio CV?",
        answer: "Yes! Your live portfolio includes a dedicated CV View mode with printable formatting and quick export capabilities for job applications."
      }
    ]
  });
  const [savingAboutCms, setSavingAboutCms] = useState(false);

  // Contact CMS Settings State
  const [contactSettings, setContactSettings] = useState<ContactSettings>({
    contactTitle: "Contact Saamio Support",
    contactSubtitle: "Have questions, feedback, or need administrative assistance? Fill out the form below to send an email directly to admin.saamio@gmail.com.",
    contactInstructions: "Fill in your email, subject line, and detailed message below.",
    subjectPlaceholder: "Inquiry regarding portfolio approval / feature...",
    directEmailNotice: "Direct emails are delivered straight to our founder's support inbox.",
    recipientEmail: "admin.saamio@gmail.com",
  });
  const [savingContactCms, setSavingContactCms] = useState(false);

  // Builder CMS Settings State
  const [builderSettings, setBuilderSettings] = useState<BuilderSettings>({
    declarationText: "I hereby declare that all academic qualification marks, years, institution details, work experiences, and credentials provided above are accurate and truthful to the best of my knowledge.",
    personalSectionTitle: "1. Basic Profile & Social Links",
    academicSectionTitle: "2. Academic Qualifications & Rearrangeable Timeline",
    skillsSectionTitle: "3. Technical Skills, Hobbies & Spoken Languages",
    servicesSectionTitle: "4. Services Offered & Professional Pricing",
    experienceSectionTitle: "5. Work Experience Timeline",
    projectsSectionTitle: "6. Featured Projects Grid & GitHub Links",
    certificatesSectionTitle: "7. Certificates & Visual Credentials",
    learningCertsTitle: "7. Learning Foundational Certificates & Credentials",
    achievementCertsTitle: "8. Achievements Certificates & Recognitions",
    professionalCertsTitle: "9. Professional Certifications & Industry Credentials",
    profileTabPortfolioLabel: "Your Portfolio",
  });
  const [savingBuilderCms, setSavingBuilderCms] = useState(false);

  // Guest Modal CMS Settings State
  const [guestSettings, setGuestSettings] = useState<GuestModalSettings>({
    guestModalTitle: "Profolio.",
    guestModalBody: "Build your verified interactive portfolio, academic timeline, and professional credentials.",
    googleButtonText: "Login with Google",
    guestButtonText: "Continue as Guest",
  });
  const [savingGuestCms, setSavingGuestCms] = useState(false);

  // Header & Footer CMS Settings State
  const [headerFooterSettings, setHeaderFooterSettings] = useState<HeaderFooterSettings>({
    logoText: "Profolio.",
    logoTagline: "The Premier Animated Developer Portfolio Platform",
    copyrightNotice: "© 2026 Profolio. All Rights Reserved.",
    developerCredits: "Powered by Saamio",
    developerCreditsUrl: "https://saamio.com",
    footerLinksText: "Privacy Policy, Terms of Service, Contact Support",
  });
  const [savingHeaderFooterCms, setSavingHeaderFooterCms] = useState(false);

  // Admin Editing User Portfolio Modal State
  const [editingUserUid, setEditingUserUid] = useState<string | null>(null);

  const ALLOWED_ADMIN_EMAILS = ["abdullahone2006@gmail.com", "admin.saamio@gmail.com"];

  // Check Admin Access
  useEffect(() => {
    async function checkAdminStatus() {
      if (!user) {
        setIsAdmin(false);
        return;
      }
      try {
        const uRef = doc(db, "users", user.uid);
        const uSnap = await getDoc(uRef);
        const userEmail = (user.email || uSnap.data()?.email || "").toLowerCase().trim();

        if (ALLOWED_ADMIN_EMAILS.includes(userEmail)) {
          setIsAdmin(true);
          if (uSnap.exists() && uSnap.data().role !== "admin") {
            await updateDoc(uRef, { role: "admin" });
          }
        } else {
          setIsAdmin(false);
        }
      } catch (err) {
        console.error("Error checking admin role:", err);
        setIsAdmin(false);
      }
    }
    if (!authLoading) checkAdminStatus();
  }, [user, authLoading]);

  // Fetch All Users & CMS Settings
  const fetchAllUsers = async () => {
    setLoadingUsers(true);
    try {
      const q = query(collection(db, "users"));
      const snap = await getDocs(q);

      // Strip role: "admin" from any unauthorized user accounts
      snap.docs.forEach(async (d) => {
        const dData = d.data();
        const em = (dData.email || "").toLowerCase().trim();
        if (dData.role === "admin" && !ALLOWED_ADMIN_EMAILS.includes(em)) {
          console.warn(`Stripping unauthorized admin role from ${em}`);
          try {
            await updateDoc(doc(db, "users", d.id), { role: "user" });
          } catch (e) {
            console.error("Error stripping admin role:", e);
          }
        }
      });

      const list: UserAdminRecord[] = snap.docs.map((d) => ({
        uid: d.id,
        displayName: d.data().displayName || "User",
        email: d.data().email || "N/A",
        photoURL: d.data().photoURL || undefined,
        customPhotoURL: d.data().customPhotoURL || undefined,
        role: d.data().role || "user",
        accountStatus: d.data().accountStatus || "active",
        isDeactivated: d.data().isDeactivated ?? (d.data().accountStatus === "deactivated"),
        wasDeletedByAdmin: d.data().wasDeletedByAdmin || false,
        isPrivate: d.data().isPrivate ?? d.data().portfolioData?.isPrivate ?? true,
        isFeatured: d.data().isFeatured ?? false,
        likesCount: d.data().likesCount || 0,
        portfolioStatus: d.data().portfolioStatus || "not_submitted",
        requestedUnpause: d.data().requestedUnpause ?? d.data().portfolioData?.requestedUnpause ?? false,
        unpauseMessage: d.data().unpauseMessage || d.data().requestUnpauseMessage || d.data().portfolioData?.unpauseMessage || d.data().portfolioData?.requestUnpauseMessage || "",
        requestUnpauseMessage: d.data().requestUnpauseMessage || d.data().unpauseMessage || d.data().portfolioData?.requestUnpauseMessage || "",
        rejectionReason: d.data().rejectionReason || "",
        submittedAt: d.data().submittedAt || null,
        createdAt: d.data().createdAt || null,
        portfolioData: d.data().portfolioData || {},
      }));

      setUsersList(list);

      // Fetch Homepage CMS Settings
      const cmsSnap = await getDoc(doc(db, "settings", "homepage"));
      if (cmsSnap.exists()) {
        setCmsSettings((prev) => ({ ...prev, ...cmsSnap.data() }));
      }

      // Fetch Explore CMS Settings
      const exploreSnap = await getDoc(doc(db, "settings", "explore"));
      if (exploreSnap.exists()) {
        setExploreSettings((prev) => ({ ...prev, ...exploreSnap.data() }));
      }

      // Fetch Contact CMS Settings
      const contactSnap = await getDoc(doc(db, "settings", "contact"));
      if (contactSnap.exists()) {
        setContactSettings((prev) => ({ ...prev, ...contactSnap.data() }));
      }

      // Fetch Builder CMS Settings
      const builderSnap = await getDoc(doc(db, "settings", "builder"));
      if (builderSnap.exists()) {
        setBuilderSettings((prev) => ({ ...prev, ...builderSnap.data() }));
      }

      // Fetch Guest Modal CMS Settings
      const guestSnap = await getDoc(doc(db, "settings", "guest_modal"));
      if (guestSnap.exists()) {
        setGuestSettings((prev) => ({ ...prev, ...guestSnap.data() }));
      }

      // Fetch Header & Footer CMS Settings
      const hfSnap = await getDoc(doc(db, "settings", "header_footer"));
      if (hfSnap.exists()) {
        setHeaderFooterSettings((prev) => ({ ...prev, ...hfSnap.data() }));
      }

      // Fetch About Page CMS Settings
      const aboutSnap = await getDoc(doc(db, "settings", "about_page_cms"));
      if (aboutSnap.exists()) {
        setAboutSettings((prev) => ({ ...prev, ...aboutSnap.data() }));
      }
    } catch (err) {
      console.error("Error fetching users for admin:", err);
      toast.error("Failed to load users list.");
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (isAdmin) fetchAllUsers();
  }, [isAdmin]);

  if (authLoading || isAdmin === null) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 font-sans font-bold">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-zinc-500">Verifying Admin Permissions...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex-1 max-w-md w-full mx-auto px-4 py-16 flex items-center justify-center text-center font-sans font-bold">
        <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 shadow-2xl space-y-4">
          <div className="p-3 rounded-full bg-red-100 dark:bg-red-950 text-red-600 w-max mx-auto border border-red-300">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">Access Denied</h1>
          <Link href="/">
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-2 rounded-xl">Back to Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Handle Approve Portfolio
  const handleApprovePortfolio = async (targetUid: string) => {
    try {
      const uRef = doc(db, "users", targetUid);
      await updateDoc(uRef, {
        portfolioStatus: "approved",
        "portfolioData.portfolioStatus": "approved",
        rejectionReason: deleteField(),
        requestedUnpause: false,
        unpauseMessage: deleteField(),
        requestUnpauseMessage: deleteField(),
      });
      toast.success("Portfolio approved & published live! Exclamation alert removed. 🟢");
      fetchAllUsers();
    } catch (err) {
      console.error("Error approving portfolio:", err);
      toast.error("Failed to approve portfolio.");
    }
  };

  // Handle Pause Portfolio
  const handlePausePortfolio = async (targetUid: string) => {
    try {
      const uRef = doc(db, "users", targetUid);
      await updateDoc(uRef, { portfolioStatus: "paused", "portfolioData.portfolioStatus": "paused" });
      toast.success("Portfolio paused ⏸️");
      fetchAllUsers();
    } catch (err) {
      console.error("Error pausing portfolio:", err);
      toast.error("Failed to pause portfolio.");
    }
  };

  // Handle Account Deactivation Toggle
  const handleToggleAccountDeactivation = async (targetUid: string, currentDeactivated?: boolean) => {
    const targetUser = usersList.find((u) => u.uid === targetUid);
    const targetEmail = (targetUser?.email || "").toLowerCase().trim();
    const isTargetAdmin = targetUser?.role === "admin" || ALLOWED_ADMIN_EMAILS.includes(targetEmail);

    if (targetUid === user?.uid || isTargetAdmin) {
      toast.error("Admins cannot deactivate their own or another admin's account!");
      return;
    }

    try {
      const uRef = doc(db, "users", targetUid);
      const nextDeactivated = !currentDeactivated;
      await updateDoc(uRef, {
        isDeactivated: nextDeactivated,
        accountStatus: nextDeactivated ? "deactivated" : "active",
        portfolioStatus: nextDeactivated ? "paused" : "approved",
        "portfolioData.portfolioStatus": nextDeactivated ? "paused" : "approved",
        deactivatedBy: nextDeactivated ? "admin" : deleteField(),
      });
      toast.success(nextDeactivated ? "Account deactivated by Admin ⏸️" : "Account reactivated 🟢");
      fetchAllUsers();
    } catch (err) {
      console.error("Error toggling account deactivation:", err);
      toast.error("Failed to update account status.");
    }
  };

  // Handle Approve Deleted/Re-registering User Reapproval
  const handleApproveReapprovalUser = async (userRecord: UserAdminRecord) => {
    try {
      const uRef = doc(db, "users", userRecord.uid);
      await updateDoc(uRef, {
        accountStatus: "active",
        isDeactivated: false,
        wasDeletedByAdmin: false,
        portfolioStatus: "approved",
        "portfolioData.portfolioStatus": "approved",
        deactivatedBy: deleteField(),
      });

      // Remove from deleted_emails registry
      if (userRecord.email) {
        try {
          await deleteDoc(doc(db, "deleted_emails", userRecord.email.toLowerCase()));
        } catch (e) {
          console.warn("Deleted email cleanup notice:", e);
        }
      }

      toast.success("User re-registration approved! Account access & portfolio restored 🟢");
      fetchAllUsers();
    } catch (err) {
      console.error("Error approving user reapproval:", err);
      toast.error("Failed to restore user access.");
    }
  };

  // Handle Reject Deleted/Re-registering User Request
  const handleRejectReapprovalUser = async (userRecord: UserAdminRecord) => {
    try {
      const uRef = doc(db, "users", userRecord.uid);
      await updateDoc(uRef, {
        accountStatus: "reapproval_rejected",
      });
      toast.success("Re-registration request rejected.");
      fetchAllUsers();
    } catch (err) {
      console.error("Error rejecting reapproval request:", err);
      toast.error("Failed to reject request.");
    }
  };

  // Handle Dynamic Portfolio Status Switch (Approved & Live vs Paused)
  const handleUpdatePortfolioStatus = async (targetUid: string, newStatus: string) => {
    try {
      const uRef = doc(db, "users", targetUid);
      await updateDoc(uRef, {
        portfolioStatus: newStatus,
        "portfolioData.portfolioStatus": newStatus,
        requestedUnpause: false,
        unpauseMessage: deleteField(),
        requestUnpauseMessage: deleteField(),
      });
      if (newStatus === "paused") {
        toast.success("Portfolio paused by Admin ⏸️");
      } else if (newStatus === "approved") {
        toast.success("Portfolio approved & published live! 🟢 Exclamation alert removed.");
      } else {
        toast.success(`Updated portfolio status to ${newStatus}`);
      }
      fetchAllUsers();
    } catch (err) {
      console.error("Error updating portfolio status:", err);
      toast.error("Failed to update status.");
    }
  };

  // Handle Confirm Rejection
  const handleConfirmReject = async () => {
    if (!rejectingUid) return;
    try {
      const uRef = doc(db, "users", rejectingUid);
      await updateDoc(uRef, {
        portfolioStatus: "rejected",
        rejectionReason: rejectionReasonText.trim() || "Needs revision before approval.",
      });
      toast.success("Portfolio rejected with feedback.");
      setRejectingUid(null);
      setRejectionReasonText("");
      fetchAllUsers();
    } catch (err) {
      console.error("Error rejecting portfolio:", err);
      toast.error("Failed to reject portfolio.");
    }
  };

  // Handle Toggle Featured Creator Pin
  const handleToggleFeatured = async (targetUid: string, currentFeatured?: boolean) => {
    try {
      const uRef = doc(db, "users", targetUid);
      await updateDoc(uRef, { isFeatured: !currentFeatured });
      toast.success(!currentFeatured ? "Creator pinned to Homepage! ✨" : "Unpinned from Homepage.");
      fetchAllUsers();
    } catch (err) {
      console.error("Error toggling featured:", err);
      toast.error("Failed to update feature status.");
    }
  };

  // Handle Confirmed Privacy Toggle Modal Execution
  const handleConfirmPrivacyToggle = async () => {
    if (!privacyModalUser) return;
    const nextPrivate = !privacyModalUser.isPrivate;
    try {
      const uRef = doc(db, "users", privacyModalUser.uid);
      await updateDoc(uRef, {
        isPrivate: nextPrivate,
        "portfolioData.isPrivate": nextPrivate,
      });
      toast.success(nextPrivate ? "Portfolio set to Private 🔒" : "Portfolio set to Public 🌐");
      setPrivacyModalUser(null);
      fetchAllUsers();
    } catch (err) {
      console.error("Error updating privacy:", err);
      toast.error("Failed to update privacy status.");
    }
  };

  // Delete Handlers (Protected for Admin)
  const handleConfirmDeleteUserProfile = async () => {
    if (!deletingUser) return;
    const isTargetAdmin = ALLOWED_ADMIN_EMAILS.includes((deletingUser.email || "").toLowerCase().trim());
    if (deletingUser.role === "admin" || isTargetAdmin || deletingUser.uid === user?.uid) {
      toast.error("Admin profiles cannot be deleted!");
      setDeletingUser(null);
      return;
    }
    try {
      // Record email in deleted_emails so if they sign in again later, it triggers reapproval workflow!
      if (deletingUser.email) {
        await setDoc(doc(db, "deleted_emails", deletingUser.email.toLowerCase()), {
          email: deletingUser.email.toLowerCase(),
          deletedAt: serverTimestamp(),
        });
      }

      await updateDoc(doc(db, "users", deletingUser.uid), {
        accountStatus: "deleted",
        wasDeletedByAdmin: true,
        isDeactivated: true,
      });
      toast.success(`Deleted user account for ${deletingUser.displayName}`);
      setDeletingUser(null);
      fetchAllUsers();
    } catch (err) {
      console.error("Error deleting user profile:", err);
      toast.error("Failed to delete user profile.");
    }
  };

  const handleConfirmDeletePortfolioOnly = async () => {
    if (!deletingUser) return;
    try {
      const uRef = doc(db, "users", deletingUser.uid);
      await updateDoc(uRef, {
        portfolioData: {},
        portfolioStatus: "not_submitted",
        rejectionReason: deleteField(),
      });
      toast.success(`Reset portfolio data for ${deletingUser.displayName}`);
      setDeletingUser(null);
      fetchAllUsers();
    } catch (err) {
      console.error("Error resetting portfolio data:", err);
      toast.error("Failed to reset portfolio data.");
    }
  };

  const handleUnpublishPortfolioWithoutDataLoss = async () => {
    if (!deletingUser) return;
    try {
      const uRef = doc(db, "users", deletingUser.uid);
      await updateDoc(uRef, {
        portfolioStatus: "not_submitted",
        "portfolioData.portfolioStatus": "not_submitted",
      });
      toast.success(`Unpublished live portfolio for ${deletingUser.displayName}. Saved data preserved 🟢`);
      setDeletingUser(null);
      fetchAllUsers();
    } catch (err) {
      console.error("Error unpublishing portfolio:", err);
      toast.error("Failed to unpublish portfolio.");
    }
  };

  // Save Homepage CMS Settings
  const handleSaveCmsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCms(true);
    try {
      await setDoc(doc(db, "settings", "homepage"), cmsSettings, { merge: true });
      toast.success("Homepage written text & hero settings saved!");
    } catch (err) {
      console.error("Error saving homepage CMS:", err);
      toast.error("Failed to save homepage settings.");
    } finally {
      setSavingCms(false);
    }
  };

  // Save Explore CMS Settings
  const handleSaveExploreCmsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExploreCms(true);
    try {
      await setDoc(doc(db, "settings", "explore"), exploreSettings, { merge: true });
      toast.success("Explore page CMS settings saved!");
    } catch (err) {
      console.error("Error saving explore CMS:", err);
      toast.error("Failed to save explore settings.");
    } finally {
      setSavingExploreCms(false);
    }
  };

  // Save Contact CMS Settings
  const handleSaveContactCmsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContactCms(true);
    try {
      await setDoc(doc(db, "settings", "contact"), contactSettings, { merge: true });
      toast.success("Contact page CMS settings saved!");
    } catch (err) {
      console.error("Error saving contact CMS:", err);
      toast.error("Failed to save contact settings.");
    } finally {
      setSavingContactCms(false);
    }
  };

  // Save Builder CMS Settings
  const handleSaveBuilderCmsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBuilderCms(true);
    try {
      await setDoc(doc(db, "settings", "builder"), builderSettings, { merge: true });
      toast.success("Builder CMS settings saved!");
    } catch (err) {
      console.error("Error saving builder CMS:", err);
      toast.error("Failed to save builder settings.");
    } finally {
      setSavingBuilderCms(false);
    }
  };

  // Save Guest Modal CMS Settings
  const handleSaveGuestCmsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGuestCms(true);
    try {
      await setDoc(doc(db, "settings", "guest_modal"), guestSettings, { merge: true });
      toast.success("Guest Modal CMS settings saved!");
    } catch (err) {
      console.error("Error saving guest modal CMS:", err);
      toast.error("Failed to save guest modal settings.");
    } finally {
      setSavingGuestCms(false);
    }
  };

  // Save Header & Footer CMS Settings
  const handleSaveHeaderFooterCmsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHeaderFooterCms(true);
    try {
      await setDoc(doc(db, "settings", "header_footer"), headerFooterSettings, { merge: true });
      toast.success("Header & Footer CMS settings saved!");
    } catch (err) {
      console.error("Error saving header & footer CMS:", err);
      toast.error("Failed to save header & footer settings.");
    } finally {
      setSavingHeaderFooterCms(false);
    }
  };

  // Save About Page CMS Settings
  const handleSaveAboutCmsSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAboutCms(true);
    try {
      await setDoc(doc(db, "settings", "about_page_cms"), aboutSettings, { merge: true });
      toast.success("About Page & FAQ CMS settings saved!");
    } catch (err) {
      console.error("Error saving About CMS:", err);
      toast.error("Failed to save About Page settings.");
    } finally {
      setSavingAboutCms(false);
    }
  };

  // CSV Export Handler
  const handleExportCSV = () => {
    if (usersList.length === 0) {
      toast.error("No users to export.");
      return;
    }

    const headers = [
      "Display Name",
      "Email Address",
      "Account Joining Date",
      "Location (City & Country)",
      "Mobile/WhatsApp Number",
    ];

    const rows = usersList.map((u) => {
      const pData = u.portfolioData || {};
      const joiningDate = u.createdAt?.seconds
        ? new Date(u.createdAt.seconds * 1000).toLocaleDateString()
        : u.createdAt?.toDate
        ? u.createdAt.toDate().toLocaleDateString()
        : "N/A";

      const location = pData.location || pData.highSchoolCity || pData.highSchoolCountry || "N/A";
      const mobileNumber = pData.phone || pData.mobileNumber || u.portfolioData?.phone || "N/A";

      return [
        `"${(u.displayName || "").replace(/"/g, '""')}"`,
        `"${(u.email || "").replace(/"/g, '""')}"`,
        `"${joiningDate}"`,
        `"${location.replace(/"/g, '""')}"`,
        `"${mobileNumber.replace(/"/g, '""')}"`,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "profolio_users_export.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Downloaded profolio_users_export.csv 📊!");
  };

  const activeUsersList = usersList.filter(
    (u) => u.accountStatus !== "deleted" && !u.wasDeletedByAdmin
  );

  const pendingApprovalsList = activeUsersList.filter((u) => u.portfolioStatus === "pending");
  const reapprovalList = usersList.filter(
    (u) => u.accountStatus === "reapproval_pending"
  );
  const unpauseRequestsList = activeUsersList.filter((u) => Boolean(u.requestedUnpause));

  const filteredUsers = activeUsersList.filter((u) => {
    const isDeac = u.isDeactivated || u.accountStatus === "deactivated";
    const pData = u.portfolioData || {};
    const searchTarget = (
      `${u.displayName || ""} ${u.email || ""} ${u.role || ""} ${pData.location || ""} ${pData.city || ""} ${pData.country || ""} ${pData.highSchoolCity || ""} ${pData.highSchoolCountry || ""} ${pData.preUniversityCity || ""} ${pData.preUniversityCountry || ""} ${pData.mobileNumber || ""} ${pData.whatsappNumber || ""} ${pData.phone || ""} ${pData.contactEmail || ""}`
    ).toLowerCase();

    const matchesSearch = searchTarget.includes(searchQuery.toLowerCase().trim());

    if (statusFilter === "public") return matchesSearch && !u.isPrivate && !isDeac;
    if (statusFilter === "private") return matchesSearch && Boolean(u.isPrivate) && !isDeac;
    if (statusFilter === "deactivated") return matchesSearch && isDeac;
    
    if (statusFilter === "all") return matchesSearch;
    if (statusFilter === "pending") return matchesSearch && u.portfolioStatus === "pending" && !isDeac;
    if (statusFilter === "approved") return matchesSearch && u.portfolioStatus === "approved" && !isDeac;
    if (statusFilter === "paused") return matchesSearch && u.portfolioStatus === "paused" && !isDeac;
    if (statusFilter === "rejected") return matchesSearch && u.portfolioStatus === "rejected" && !isDeac;
    if (statusFilter === "not_submitted")
      return matchesSearch && (!u.portfolioStatus || u.portfolioStatus === "not_submitted" || u.portfolioStatus === "draft") && !isDeac;
    return matchesSearch;
  });

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 font-sans font-bold pb-32">
      {/* Privacy Toggle Confirmation Modal */}
      {privacyModalUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="p-3 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
              <HelpCircle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
              Confirm Privacy Change
            </h3>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {privacyModalUser.isPrivate
                ? `Are you sure you want to change ${privacyModalUser.displayName}'s profile to Public?`
                : `Are you sure you want to change ${privacyModalUser.displayName}'s profile to Private?`}
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Button variant="outline" onClick={() => setPrivacyModalUser(null)} className="text-xs font-extrabold px-5 py-2.5 rounded-xl">
                Cancel
              </Button>
              <Button onClick={handleConfirmPrivacyToggle} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl">
                Confirm Change
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectingUid && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500" />
              <span>Reject Portfolio Submission</span>
            </h3>
            <textarea
              rows={3}
              value={rejectionReasonText}
              onChange={(e) => setRejectionReasonText(e.target.value)}
              placeholder="e.g. Please add your full degree name and complete work experience details."
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setRejectingUid(null)} className="text-xs font-extrabold px-4 py-2 rounded-xl">
                Cancel
              </Button>
              <Button onClick={handleConfirmReject} className="bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl">
                Reject & Send Feedback
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Dual Choice Delete Modal */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl text-center overflow-hidden">
            <div className="p-3 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 w-max mx-auto border border-red-300 dark:border-red-800">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50 break-words px-2">
                Delete Options for {deletingUser.displayName}
              </h3>
              <p className="text-xs font-semibold text-zinc-500">Select which action you would like to execute:</p>
            </div>
            <div className="space-y-3 pt-2">
              <Button
                onClick={handleUnpublishPortfolioWithoutDataLoss}
                variant="outline"
                className="w-full h-auto min-h-[44px] border-emerald-300 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs py-3 px-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-normal text-center leading-snug break-words"
              >
                <EyeOff className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="break-words">Unpublish Live Portfolio (Reset to Not Submitted without deleting data)</span>
              </Button>

              <Button
                onClick={handleConfirmDeletePortfolioOnly}
                variant="outline"
                className="w-full h-auto min-h-[44px] border-amber-300 dark:border-amber-800/80 text-amber-700 dark:text-amber-300 font-extrabold text-xs py-3 px-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-amber-50 dark:hover:bg-amber-950/40 whitespace-normal text-center leading-snug break-words"
              >
                <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="break-words">Delete Portfolio Data Only (Reset to Not Submitted & Clear Data)</span>
              </Button>

              <Button
                onClick={handleConfirmDeleteUserProfile}
                className="w-full h-auto min-h-[44px] bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs py-3 px-4 rounded-2xl shadow-md flex items-center justify-center gap-2 whitespace-normal text-center leading-snug break-words"
              >
                <UserX className="w-4 h-4 shrink-0" />
                <span className="break-words">Delete User Profile Permanently</span>
              </Button>
            </div>
            <Button onClick={() => setDeletingUser(null)} variant="ghost" className="text-xs font-bold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Admin Control Center Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600 border border-purple-300">
            <Shield className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              Master Admin Control Center
            </h1>
            <p className="text-xs font-semibold text-zinc-500">
              Manage user portfolio approvals, restore re-registering users, pause live projects, export CSV spreadsheets, and edit website text.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="text-xs font-extrabold border-emerald-500/40 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center gap-1.5">
            <Download className="w-4 h-4" />
            <span>Export to Spreadsheet (CSV)</span>
          </Button>

          <Button onClick={fetchAllUsers} variant="outline" size="sm" className="text-xs font-extrabold border-zinc-300 rounded-2xl flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Top-Level Main Admin Button Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
        <button
          type="button"
          onClick={() => {
            setMainAdminTab("users_and_approvals");
            if (activeTab !== "users" && activeTab !== "member_portfolios" && activeTab !== "reapproval") {
              setActiveTab("users");
            }
          }}
          className={`relative p-5 rounded-3xl border transition-all text-left flex items-center justify-between overflow-hidden shadow-md group ${
            mainAdminTab === "users_and_approvals"
              ? "bg-gradient-to-r from-emerald-600/90 to-teal-700/90 text-white border-emerald-500 ring-2 ring-emerald-500/30"
              : "bg-white/80 dark:bg-zinc-900/80 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-900 dark:text-zinc-100 hover:border-emerald-500/50"
          }`}
        >
          <div className="flex items-center gap-3.5 z-10">
            <div className={`p-3 rounded-2xl ${
              mainAdminTab === "users_and_approvals" ? "bg-white/20 text-white" : "bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400"
            }`}>
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight">Manage All Users</h3>
              <p className={`text-xs font-semibold ${mainAdminTab === "users_and_approvals" ? "text-emerald-100" : "text-zinc-500"}`}>
                Accounts, Portfolios & Re-registrations
              </p>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-extrabold shrink-0 z-10 ${
            mainAdminTab === "users_and_approvals" ? "bg-white text-emerald-800" : "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
          }`}>
            {activeUsersList.length} Users
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMainAdminTab("cms");
            setActiveTab("cms");
          }}
          className={`relative p-5 rounded-3xl border transition-all text-left flex items-center justify-between overflow-hidden shadow-md group ${
            mainAdminTab === "cms"
              ? "bg-gradient-to-r from-purple-600/90 to-indigo-700/90 text-white border-purple-500 ring-2 ring-purple-500/30"
              : "bg-white/80 dark:bg-zinc-900/80 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-900 dark:text-zinc-100 hover:border-purple-500/50"
          }`}
        >
          <div className="flex items-center gap-3.5 z-10">
            <div className={`p-3 rounded-2xl ${
              mainAdminTab === "cms" ? "bg-white/20 text-white" : "bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400"
            }`}>
              <Layout className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight">CMS</h3>
              <p className={`text-xs font-semibold ${mainAdminTab === "cms" ? "text-purple-100" : "text-zinc-500"}`}>
                7 Content Management Modules
              </p>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-extrabold shrink-0 z-10 ${
            mainAdminTab === "cms" ? "bg-white text-purple-800" : "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300"
          }`}>
            7 Modules
          </span>
        </button>
      </div>

      {/* Sub-Level Control Bar for Manage All Users */}
      {mainAdminTab === "users_and_approvals" && (
        <div className="p-1.5 bg-slate-900/60 dark:bg-slate-950/60 backdrop-blur-xl rounded-2xl border border-slate-800/80 w-full sm:w-auto max-w-xl flex flex-wrap sm:flex-nowrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`relative flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 ${
              activeTab === "users" ? "text-emerald-400 font-extrabold shadow-sm" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {activeTab === "users" && (
              <motion.div
                layoutId="activeSubTab"
                className="absolute inset-0 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-500" />
              <span>All Users</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800">
                {activeUsersList.length}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("member_portfolios")}
            className={`relative flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 ${
              activeTab === "member_portfolios" ? "text-emerald-400 font-extrabold shadow-sm" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {activeTab === "member_portfolios" && (
              <motion.div
                layoutId="activeSubTab"
                className="absolute inset-0 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-teal-500" />
              <span>Member Portfolios</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-teal-950 text-teal-300 border border-teal-800">
                {activeUsersList.length}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reapproval")}
            className={`relative flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 ${
              activeTab === "reapproval" ? "text-emerald-400 font-extrabold shadow-sm" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {activeTab === "reapproval" && (
              <motion.div
                layoutId="activeSubTab"
                className="absolute inset-0 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-amber-500" />
              <span>Re-registering Requests</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-950 text-amber-300 border border-amber-800">
                {reapprovalList.length}
              </span>
            </span>
          </button>
        </div>
      )}

      {/* Sub-Level 7-Module CMS Selector Pills */}
      {mainAdminTab === "cms" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("cms")}
            className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all border flex items-center justify-center gap-1.5 ${
              activeTab === "cms" ? "bg-emerald-600 text-white border-emerald-500 shadow-md" : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50"
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Homepage</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("explore_cms")}
            className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all border flex items-center justify-center gap-1.5 ${
              activeTab === "explore_cms" ? "bg-purple-600 text-white border-purple-500 shadow-md" : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-purple-500/50"
            }`}
          >
            <Search className="w-3.5 h-3.5 text-purple-400" />
            <span>Explore</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("about_cms")}
            className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all border flex items-center justify-center gap-1.5 ${
              activeTab === "about_cms" ? "bg-amber-600 text-white border-amber-500 shadow-md" : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>About & FAQs</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("contact_cms")}
            className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all border flex items-center justify-center gap-1.5 ${
              activeTab === "contact_cms" ? "bg-blue-600 text-white border-blue-500 shadow-md" : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-blue-500/50"
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-blue-400" />
            <span>Contact</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("builder_cms")}
            className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all border flex items-center justify-center gap-1.5 ${
              activeTab === "builder_cms" ? "bg-emerald-600 text-white border-emerald-500 shadow-md" : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/50"
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>Builder</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("guest_cms")}
            className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all border flex items-center justify-center gap-1.5 ${
              activeTab === "guest_cms" ? "bg-orange-600 text-white border-orange-500 shadow-md" : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-orange-500/50"
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-orange-400" />
            <span>Guest Modal</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("header_footer_cms")}
            className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all border flex items-center justify-center gap-1.5 ${
              activeTab === "header_footer_cms" ? "bg-teal-600 text-white border-teal-500 shadow-md" : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-teal-500/50"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            <span>Header & Footer</span>
          </button>
        </div>
      )}

      {/* TAB 1: Approvals */}
      {activeTab === "approvals" && (
        <div className="space-y-8">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 space-y-6 shadow-xs">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <Clock className="w-5 h-5 text-amber-500" />
              <span>Pending Portfolio Submissions ({pendingApprovalsList.length})</span>
            </h2>

            {pendingApprovalsList.length === 0 ? (
              <p className="text-xs font-bold text-zinc-400 italic text-center py-6">No pending portfolio submissions awaiting review.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingApprovalsList.map((u) => {
                  const photo = formatImageUrl(u.customPhotoURL || u.photoURL);

                  return (
                    <div key={u.uid} className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-4 flex flex-col justify-between">
                      <div className="flex items-center gap-3">
                        {photo ? (
                          <img src={photo} alt={u.displayName} className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 font-extrabold text-lg flex items-center justify-center border-2 border-emerald-500 shrink-0">
                            {u.displayName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {u.displayName}
                          </h3>
                          {u.email === "abdullahone2006@gmail.com" && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <p className="text-xs text-zinc-500 font-semibold truncate">{u.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                        <Link href={`/portfolio/${u.uid}`} target="_blank">
                          <Button variant="outline" className="text-xs font-extrabold border-zinc-300 flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </Button>
                        </Link>
                        <div className="flex items-center gap-2">
                          <Button onClick={() => setRejectingUid(u.uid)} variant="outline" className="text-xs font-extrabold border-red-300 text-red-600 hover:bg-red-50 rounded-xl">Reject</Button>
                          <Button onClick={() => handleApprovePortfolio(u.uid)} className="text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs">Approve</Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: Deleted / Re-registering User Requests */}
      {activeTab === "reapproval" && (
        <div className="space-y-8">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 space-y-6 shadow-xs">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <UserPlus className="w-5 h-5 text-amber-500" />
              <span>Deleted / Re-registering User Requests ({reapprovalList.length})</span>
            </h2>

            {reapprovalList.length === 0 ? (
              <p className="text-xs font-bold text-zinc-400 italic text-center py-6">No previously deleted users currently requesting access.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reapprovalList.map((u) => {
                  const photo = formatImageUrl(u.customPhotoURL || u.photoURL);

                  return (
                    <div key={u.uid} className="p-5 rounded-2xl border border-amber-300 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 space-y-4 flex flex-col justify-between">
                      <div className="flex items-center gap-3">
                        {photo ? (
                          <img src={photo} alt={u.displayName} className="w-12 h-12 rounded-full object-cover border-2 border-amber-500 shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 font-extrabold text-lg flex items-center justify-center border-2 border-amber-500 shrink-0">
                            {u.displayName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                            {u.displayName}
                          </h3>
                          {u.email === "abdullahone2006@gmail.com" && (
                            <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                          )}
                          <p className="text-xs text-zinc-500 font-semibold truncate">{u.email}</p>
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-300 mt-1">
                            <span>Admin-Deleted Re-registration Request ⏳</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-amber-200 dark:border-amber-900/40">
                        <Button onClick={() => handleRejectReapprovalUser(u)} variant="outline" className="w-full sm:w-auto text-xs font-extrabold border-red-300 text-red-600 hover:bg-red-50 rounded-xl py-2">
                          Reject Access
                        </Button>
                        <Button onClick={() => handleApproveReapprovalUser(u)} className="w-full sm:w-auto text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs py-2 flex items-center justify-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Approve & Restore User Access</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: All Users Table */}
      {activeTab === "users" && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 space-y-6 shadow-xs">

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search by name, email, country, city, mobile..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-zinc-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-extrabold text-zinc-800 dark:text-zinc-200"
              >
                <option value="all">All Visibilities (Public, Private & Deactivated)</option>
                <option value="public">Public Portfolios 🌐</option>
                <option value="private">Private Portfolios 🔒</option>
                <option value="deactivated">Deactivated Accounts ⏸️</option>
              </select>
            </div>
          </div>


          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-xs font-semibold">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-3 text-center w-10">#</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Homepage Pin</th>
                  <th className="py-3 px-4">Visibility</th>
                  <th className="py-3 px-4">Joining Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredUsers.map((u, idx) => {
                  const photo = formatImageUrl(u.customPhotoURL || u.photoURL);
                  const joiningDateStr = u.createdAt?.seconds
                    ? new Date(u.createdAt.seconds * 1000).toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "N/A";

                  return (
                    <tr key={u.uid} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-950/50 transition-colors">
                      <td className="py-3.5 px-3 text-center font-extrabold text-zinc-400 text-xs">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {photo ? (
                            <img src={photo} alt={u.displayName} className="w-9 h-9 rounded-full object-cover border border-emerald-500 shrink-0" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-600 font-extrabold text-xs flex items-center justify-center shrink-0">
                              {u.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                              {u.displayName}
                            </p>
                            {u.email === "abdullahone2006@gmail.com" && (
                              <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                            )}
                            <p className="text-[11px] text-zinc-400 truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Direct Pin to Homepage Toggle Column */}
                      <td className="py-3.5 px-4">
                        <Button
                          type="button"
                          onClick={() => handleToggleFeatured(u.uid, u.isFeatured)}
                          variant="outline"
                          className={`text-[11px] font-extrabold rounded-xl px-2.5 py-1 flex items-center gap-1 ${
                            u.isFeatured ? "bg-amber-100 text-amber-700 border-amber-300" : "border-zinc-300 text-zinc-600"
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                          <span>{u.isFeatured ? "Pinned" : "Pin"}</span>
                        </Button>
                      </td>

                      <td className="py-3.5 px-4">
                        {u.isDeactivated || u.accountStatus === "deactivated" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/80 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
                            <PauseCircle className="w-3 h-3" />
                            <span>Deactivated ⏸️</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPrivacyModalUser(u)}
                            className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border cursor-pointer ${
                              u.isPrivate ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-emerald-50 text-emerald-700 border-emerald-300"
                            }`}
                          >
                            {u.isPrivate ? <Lock className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            <span>{u.isPrivate ? "Private" : "Public"}</span>
                          </button>
                        )}
                      </td>

                      {/* Joining Date Column */}
                      <td className="py-3.5 px-4 text-zinc-500 font-bold">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>{joiningDateStr}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Deactivate / Reactivate Account Button (Hidden for Protected Admins) */}
                          {!(u.role === "admin" || ALLOWED_ADMIN_EMAILS.includes((u.email || "").toLowerCase().trim()) || u.uid === user?.uid) && (
                            <Button
                              onClick={() => handleToggleAccountDeactivation(u.uid, u.isDeactivated)}
                              variant="outline"
                              size="sm"
                              className={`h-8 text-[11px] font-extrabold rounded-xl px-2.5 flex items-center gap-1 ${
                                u.isDeactivated ? "border-amber-300 bg-amber-50 text-amber-700" : "border-zinc-300 text-zinc-600 hover:bg-zinc-100"
                              }`}
                            >
                              <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                              <span>{u.isDeactivated ? "Reactivate" : "Deactivate"}</span>
                            </Button>
                          )}

                          {/* Admin profiles cannot be deleted! */}
                          {u.role === "admin" || ALLOWED_ADMIN_EMAILS.includes((u.email || "").toLowerCase().trim()) || u.uid === user?.uid ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300 select-none">
                              <Shield className="w-3 h-3 text-purple-600" />
                              <span>Protected</span>
                            </span>
                          ) : (
                            <Button onClick={() => setDeletingUser(u)} variant="ghost" size="sm" className="h-8 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5" title="Delete User">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Member Portfolios Table */}
      {activeTab === "member_portfolios" && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 space-y-6 shadow-xs">
          {unpauseRequestsList.length > 0 && (
            <div className="p-4 sm:p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 space-y-3 shadow-sm">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <h3 className="text-sm font-extrabold text-amber-900 dark:text-amber-100">
                  Pending Creator Unpause Requests ({unpauseRequestsList.length})
                </h3>
              </div>
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                The following creators have requested to make their Admin-paused portfolios live again:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {unpauseRequestsList.map((u) => (
                  <div key={u.uid} className="p-3 rounded-2xl bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-900/60 flex items-center justify-between gap-3 shadow-xs">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 truncate">{u.displayName}</p>
                      <p className="text-[11px] text-zinc-400 truncate">{u.email}</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setMasterViewUser(u)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3 py-1.5 rounded-xl shrink-0"
                    >
                      Review in Master View
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
              <input type="text" placeholder="Search member portfolios..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-zinc-400" />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                <option value="all">All Submission Statuses</option>
                <option value="pending">Pending Review</option>
                <option value="approved">Approved & Live</option>
                <option value="deactivated">Deactivated ⏸️</option>
                <option value="paused">Paused</option>
                <option value="rejected">Rejected</option>
                <option value="not_submitted">Not Yet Submitted</option>
              </select>
            </div>
          </div>


          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-xs font-semibold">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Member Portfolio</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Privacy</th>
                  <th className="py-3 px-4 text-right">Master Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredUsers.map((u) => {
                  const photo = formatImageUrl(u.customPhotoURL || u.photoURL);
                  const isUnsubmitted = u.portfolioStatus === "not_submitted" || u.portfolioStatus === "draft" || !u.portfolioStatus;

                  return (
                    <tr key={u.uid} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-950/50 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {photo ? (
                            <img src={photo} alt={u.displayName} className="w-9 h-9 rounded-full object-cover border border-teal-500 shrink-0" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-600 font-extrabold text-xs flex items-center justify-center shrink-0">
                              {u.displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                              {u.displayName}
                            </p>
                            {u.email === "abdullahone2006@gmail.com" && (
                              <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">Founder of Profolio by Saamio</p>
                            )}
                            <p className="text-[11px] text-zinc-400 truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {u.isDeactivated || u.accountStatus === "deactivated" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
                            <PauseCircle className="w-3.5 h-3.5" />
                            <span>Deactivated ⏸️</span>
                          </span>
                        ) : isUnsubmitted ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border border-zinc-300 dark:border-zinc-700">
                            Not Yet Submitted
                          </span>
                        ) : u.portfolioStatus === "approved" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                            Approved & Live
                          </span>
                        ) : u.portfolioStatus === "paused" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
                            Paused by Admin
                          </span>
                        ) : u.portfolioStatus === "paused_by_creator" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
                            Paused by Creator
                          </span>
                        ) : u.portfolioStatus === "pending" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                            Pending Review
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-zinc-700 capitalize">
                            {u.portfolioStatus || "Draft"}
                          </span>
                        )}
                        {u.requestedUnpause && !u.isDeactivated && u.accountStatus !== "deactivated" && (
                          <div className="pt-1 flex items-center gap-1">
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500 text-white shadow-2xs border border-amber-600">
                              ⚠️ ! Unpause Request Pending
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {u.isDeactivated || u.accountStatus === "deactivated" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
                            <PauseCircle className="w-3 h-3" />
                            <span>Deactivated ⏸️</span>
                          </span>
                        ) : (
                          <span className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                            u.isPrivate ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-emerald-50 text-emerald-700 border-emerald-300"
                          }`}>
                            {u.isPrivate ? <Lock className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            <span>{u.isPrivate ? "Private" : "Public"}</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end">
                          <Button
                            onClick={() => setMasterViewUser(u)}
                            size="sm"
                            className="h-8 text-[11px] font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl shadow-xs shrink-0 flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Portfolio (Admin Master View)</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Homepage CMS */}
      {activeTab === "cms" && (
        <form onSubmit={handleSaveCmsSettings} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>Homepage Hero & Features Written Text Settings</span>
            </h2>
            <Button type="submit" disabled={savingCms} className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 shrink-0">
              <Save className="w-4 h-4" />
              <span>{savingCms ? "Saving CMS..." : "Save Homepage Text"}</span>
            </Button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Main Hero Title</label>
              <input type="text" value={cmsSettings.heroTitle} onChange={(e) => setCmsSettings((prev) => ({ ...prev, heroTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Main Hero Subtitle</label>
              <textarea rows={2} value={cmsSettings.heroSubtitle} onChange={(e) => setCmsSettings((prev) => ({ ...prev, heroSubtitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 space-y-2">
                <label className="block text-xs font-extrabold text-emerald-600">Feature Card 1 Title</label>
                <input type="text" value={cmsSettings.featureCard1Title} onChange={(e) => setCmsSettings((prev) => ({ ...prev, featureCard1Title: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                <textarea rows={3} value={cmsSettings.featureCard1Desc} onChange={(e) => setCmsSettings((prev) => ({ ...prev, featureCard1Desc: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold resize-none" />
              </div>

              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 space-y-2">
                <label className="block text-xs font-extrabold text-emerald-600">Feature Card 2 Title</label>
                <input type="text" value={cmsSettings.featureCard2Title} onChange={(e) => setCmsSettings((prev) => ({ ...prev, featureCard2Title: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                <textarea rows={3} value={cmsSettings.featureCard2Desc} onChange={(e) => setCmsSettings((prev) => ({ ...prev, featureCard2Desc: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold resize-none" />
              </div>

              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 space-y-2">
                <label className="block text-xs font-extrabold text-emerald-600">Feature Card 3 Title</label>
                <input type="text" value={cmsSettings.featureCard3Title} onChange={(e) => setCmsSettings((prev) => ({ ...prev, featureCard3Title: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                <textarea rows={3} value={cmsSettings.featureCard3Desc} onChange={(e) => setCmsSettings((prev) => ({ ...prev, featureCard3Desc: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold resize-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Button 1 Label (Build Portfolio Button)</label>
                <input type="text" value={cmsSettings.btn1Text || "Build Your Portfolio 🚀"} onChange={(e) => setCmsSettings((prev) => ({ ...prev, btn1Text: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Button 2 Label (Explore Directory Button)</label>
                <input type="text" value={cmsSettings.btn2Text || "Explore Talent Directory 🌐"} onChange={(e) => setCmsSettings((prev) => ({ ...prev, btn2Text: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB: Explore Page CMS */}
      {activeTab === "explore_cms" && (
        <form onSubmit={handleSaveExploreCmsSettings} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-purple-500 shrink-0" />
              <span>Explore Talent Page CMS</span>
            </h2>
            <Button type="submit" disabled={savingExploreCms} className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 shrink-0">
              <Save className="w-4 h-4" />
              <span>{savingExploreCms ? "Saving..." : "Save Explore Text"}</span>
            </Button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Explore Page Banner Title</label>
              <input type="text" value={exploreSettings.exploreTitle} onChange={(e) => setExploreSettings((prev) => ({ ...prev, exploreTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Explore Subtitle Text</label>
              <textarea rows={2} value={exploreSettings.exploreSubtitle} onChange={(e) => setExploreSettings((prev) => ({ ...prev, exploreSubtitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Directory Search Bar Placeholder Text</label>
              <input type="text" value={exploreSettings.searchPlaceholderText} onChange={(e) => setExploreSettings((prev) => ({ ...prev, searchPlaceholderText: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-purple-600">Tab 1 Custom Label ("All Creators")</label>
                <input type="text" value={exploreSettings.tabAllCreatorsLabel || "All Creators"} onChange={(e) => setExploreSettings((prev) => ({ ...prev, tabAllCreatorsLabel: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-purple-600">Tab 2 Custom Label ("Top Creators")</label>
                <input type="text" value={exploreSettings.tabTopCreatorsLabel || "Top Creators"} onChange={(e) => setExploreSettings((prev) => ({ ...prev, tabTopCreatorsLabel: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB: About Page CMS */}
      {activeTab === "about_cms" && (
        <form onSubmit={handleSaveAboutCmsSettings} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-500 shrink-0" />
              <span>About & FAQ Page CMS</span>
            </h2>
            <Button type="submit" disabled={savingAboutCms} className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 shrink-0">
              <Save className="w-4 h-4" />
              <span>{savingAboutCms ? "Saving..." : "Save About Settings"}</span>
            </Button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">About Page Hero Title</label>
              <input type="text" value={aboutSettings.heroTitle} onChange={(e) => setAboutSettings((prev) => ({ ...prev, heroTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">About Page Hero Subtitle</label>
              <textarea rows={2} value={aboutSettings.heroSubtitle} onChange={(e) => setAboutSettings((prev) => ({ ...prev, heroSubtitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-amber-600">Platform Overview Heading</label>
              <input type="text" value={aboutSettings.overviewTitle} onChange={(e) => setAboutSettings((prev) => ({ ...prev, overviewTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-amber-600">Platform Overview Body Paragraph</label>
              <textarea rows={3} value={aboutSettings.overviewText} onChange={(e) => setAboutSettings((prev) => ({ ...prev, overviewText: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none" />
            </div>

            {/* Dynamic FAQ Manager */}
            <div className="space-y-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-amber-500" />
                  <span>Frequently Asked Questions Manager ({aboutSettings.faqs?.length || 0})</span>
                </h3>
                <Button
                  type="button"
                  onClick={() => setAboutSettings((prev) => ({ ...prev, faqs: [...(prev.faqs || []), { question: "", answer: "" }] }))}
                  variant="outline"
                  size="sm"
                  className="border-amber-300 text-amber-600 font-extrabold text-xs rounded-xl flex items-center gap-1"
                >
                  <span>+ Add FAQ Item</span>
                </Button>
              </div>

              {(aboutSettings.faqs || []).map((faq, idx) => (
                <div key={idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 space-y-3 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-600">FAQ #{idx + 1}</span>
                    <Button
                      type="button"
                      onClick={() => setAboutSettings((prev) => ({ ...prev, faqs: prev.faqs.filter((_, i) => i !== idx) }))}
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700 font-extrabold text-xs h-7 px-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-zinc-600 dark:text-zinc-400">Question</label>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => {
                        const nextFaqs = [...aboutSettings.faqs];
                        nextFaqs[idx].question = e.target.value;
                        setAboutSettings((prev) => ({ ...prev, faqs: nextFaqs }));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold"
                      placeholder="e.g. Is Profolio free for creators?"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold text-zinc-600 dark:text-zinc-400">Answer</label>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const nextFaqs = [...aboutSettings.faqs];
                        nextFaqs[idx].answer = e.target.value;
                        setAboutSettings((prev) => ({ ...prev, faqs: nextFaqs }));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold resize-none"
                      placeholder="e.g. Yes, Profolio is completely free..."
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      )}

      {/* TAB: Contact Page CMS */}
      {activeTab === "contact_cms" && (
        <form onSubmit={handleSaveContactCmsSettings} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-500 shrink-0" />
              <span>Contact Page Written Text CMS</span>
            </h2>
            <Button type="submit" disabled={savingContactCms} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 shrink-0">
              <Save className="w-4 h-4" />
              <span>{savingContactCms ? "Saving..." : "Save Contact Text"}</span>
            </Button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5 p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-800">
              <label className="block text-xs font-extrabold text-blue-700 dark:text-blue-300">
                Target Redirect Contact Email (Messages submit directly to this email address)
              </label>
              <input
                type="email"
                value={contactSettings.recipientEmail || "admin.saamio@gmail.com"}
                onChange={(e) => setContactSettings((prev) => ({ ...prev, recipientEmail: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-300 dark:border-blue-700 bg-white dark:bg-zinc-900 text-xs font-extrabold text-zinc-900 dark:text-zinc-50"
                placeholder="admin.saamio@gmail.com"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Main Page Header Title</label>
              <input type="text" value={contactSettings.contactTitle} onChange={(e) => setContactSettings((prev) => ({ ...prev, contactTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Contact Subtitle Text</label>
              <textarea rows={2} value={contactSettings.contactSubtitle} onChange={(e) => setContactSettings((prev) => ({ ...prev, contactSubtitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Email Instructions Text</label>
              <input type="text" value={contactSettings.contactInstructions} onChange={(e) => setContactSettings((prev) => ({ ...prev, contactInstructions: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Subject Input Placeholder</label>
              <input type="text" value={contactSettings.subjectPlaceholder} onChange={(e) => setContactSettings((prev) => ({ ...prev, subjectPlaceholder: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Direct Email Notice Text</label>
              <input type="text" value={contactSettings.directEmailNotice} onChange={(e) => setContactSettings((prev) => ({ ...prev, directEmailNotice: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>
          </div>
        </form>
      )}

      {/* TAB: Profile & Builder CMS */}
      {activeTab === "builder_cms" && (
        <form onSubmit={handleSaveBuilderCmsSettings} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>Profile & Portfolio Builder Text CMS</span>
            </h2>
            <Button type="submit" disabled={savingBuilderCms} className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 shrink-0">
              <Save className="w-4 h-4" />
              <span>{savingBuilderCms ? "Saving..." : "Save Builder Text"}</span>
            </Button>
          </div>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5 p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800">
              <label className="block text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                Profile Navigation Tab 1 Label Text (Default: "Your Portfolio")
              </label>
              <input
                type="text"
                value={builderSettings.profileTabPortfolioLabel || "Your Portfolio"}
                onChange={(e) => setBuilderSettings((prev) => ({ ...prev, profileTabPortfolioLabel: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-zinc-900 text-xs font-extrabold text-zinc-900 dark:text-zinc-50"
                placeholder="Your Portfolio"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-emerald-600">Profile Builder Main Headline Text ("Interactive Portfolio and CV Builder")</label>
              <input type="text" value={builderSettings.builderHeaderTitle || "Interactive Portfolio and CV Builder"} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, builderHeaderTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Truthfulness Declaration Statement Text</label>
              <textarea rows={3} value={builderSettings.declarationText} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, declarationText: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-600">1. Personal Details Section Heading</label>
                <input type="text" value={builderSettings.personalSectionTitle || "1. Basic Profile & Social Links"} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, personalSectionTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-600">2. Academic Section Heading</label>
                <input type="text" value={builderSettings.academicSectionTitle} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, academicSectionTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-600">3. Skills & Languages Heading</label>
                <input type="text" value={builderSettings.skillsSectionTitle} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, skillsSectionTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-600">4. Services Offered Heading</label>
                <input type="text" value={builderSettings.servicesSectionTitle} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, servicesSectionTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-600">5. Work Experience Heading</label>
                <input type="text" value={builderSettings.experienceSectionTitle} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, experienceSectionTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-600">6. Featured Projects Grid Heading</label>
                <input type="text" value={builderSettings.projectsSectionTitle} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, projectsSectionTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-600">7. Learning Foundational Certificates Heading</label>
                <input type="text" value={builderSettings.learningCertsTitle || "7. Learning Foundational Certificates & Credentials"} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, learningCertsTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-600">8. Achievements Certificates Heading</label>
                <input type="text" value={builderSettings.achievementCertsTitle || "8. Achievements Certificates & Recognitions"} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, achievementCertsTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-extrabold text-emerald-600">9. Professional Certifications Heading</label>
                <input type="text" value={builderSettings.professionalCertsTitle || "9. Professional Certifications & Industry Credentials"} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, professionalCertsTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-extrabold text-purple-600">Dashboard Saved Tab Title (Default: Liked Portfolios)</label>
                <input type="text" value={builderSettings.savedPostsTabTitle || "Liked Portfolios"} onChange={(e) => setBuilderSettings((prev) => ({ ...prev, savedPostsTabTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB: Guest Entry Modal CMS */}
      {activeTab === "guest_cms" && (
        <form onSubmit={handleSaveGuestCmsSettings} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Eye className="w-5 h-5 text-amber-500 shrink-0" />
              <span>Guest Entry Screen Modal CMS</span>
            </h2>
            <Button type="submit" disabled={savingGuestCms} className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 shrink-0">
              <Save className="w-4 h-4" />
              <span>{savingGuestCms ? "Saving..." : "Save Guest Modal Text"}</span>
            </Button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Modal Header Title</label>
              <input type="text" value={guestSettings.guestModalTitle} onChange={(e) => setGuestSettings((prev) => ({ ...prev, guestModalTitle: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Modal Subtitle / Body Copy</label>
              <textarea rows={3} value={guestSettings.guestModalBody} onChange={(e) => setGuestSettings((prev) => ({ ...prev, guestModalBody: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-amber-600">Google Login Button Label</label>
                <input type="text" value={guestSettings.googleButtonText} onChange={(e) => setGuestSettings((prev) => ({ ...prev, googleButtonText: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-amber-600">Continue as Guest Button Label</label>
                <input type="text" value={guestSettings.guestButtonText} onChange={(e) => setGuestSettings((prev) => ({ ...prev, guestButtonText: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>
            </div>
          </div>
        </form>
      )}

      {/* TAB: Header & Footer CMS */}
      {activeTab === "header_footer_cms" && (
        <form onSubmit={handleSaveHeaderFooterCmsSettings} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-500 shrink-0" />
              <span>Header & Footer CMS</span>
            </h2>
            <Button type="submit" disabled={savingHeaderFooterCms} className="w-full sm:w-auto bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 shrink-0">
              <Save className="w-4 h-4" />
              <span>{savingHeaderFooterCms ? "Saving..." : "Save Header & Footer Text"}</span>
            </Button>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-teal-600">Navbar Logo Text</label>
                <input type="text" value={headerFooterSettings.logoText} onChange={(e) => setHeaderFooterSettings((prev) => ({ ...prev, logoText: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-teal-600">Navbar Brand Tagline</label>
                <input type="text" value={headerFooterSettings.logoTagline} onChange={(e) => setHeaderFooterSettings((prev) => ({ ...prev, logoTagline: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Footer Copyright Notice ("© 2026 Profolio. All Rights Reserved.")</label>
              <input type="text" value={headerFooterSettings.copyrightNotice} onChange={(e) => setHeaderFooterSettings((prev) => ({ ...prev, copyrightNotice: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-teal-600">Developer Credits Button Text ("Powered by Saamio")</label>
                <input type="text" value={headerFooterSettings.developerCredits} onChange={(e) => setHeaderFooterSettings((prev) => ({ ...prev, developerCredits: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-teal-600">Developer Credits Destination Link URL ("https://saamio.com")</label>
                <input type="text" value={headerFooterSettings.developerCreditsUrl || "https://saamio.com"} onChange={(e) => setHeaderFooterSettings((prev) => ({ ...prev, developerCreditsUrl: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Footer Navigation Links Title Summary</label>
              <input type="text" value={headerFooterSettings.footerLinksText} onChange={(e) => setHeaderFooterSettings((prev) => ({ ...prev, footerLinksText: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-bold" />
            </div>
          </div>
        </form>
      )}

      {/* ADMIN PORTFOLIO & VISIBILITY EDITOR MODAL */}
      {editingUserUid && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4 sticky top-0 bg-white dark:bg-zinc-900 z-10">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-500" />
                <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                  Admin Control: Portfolio & Entry Visibility Editor
                </h2>
              </div>
              <Button
                onClick={() => setEditingUserUid(null)}
                variant="ghost"
                size="sm"
                className="text-zinc-500 font-bold"
              >
                ✕ Close
              </Button>
            </div>

            <PortfolioCMS
              targetUid={editingUserUid}
              onSaved={() => {
                fetchAllUsers();
                setEditingUserUid(null);
              }}
            />
          </div>
        </div>
      )}

      {/* ADMIN MASTER VIEW MODAL */}
      {masterViewUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-emerald-500/60 rounded-3xl p-6 sm:p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4 sticky top-0 bg-white dark:bg-zinc-900 z-10">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-500" />
                <div>
                  <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                    Admin Master View: {masterViewUser.displayName}'s Full Portfolio
                  </h2>
                  <p className="text-xs font-semibold text-zinc-500">
                    Master Admin bypass view — inspect full details regardless of privacy status
                  </p>
                </div>
              </div>
              <Button onClick={() => setMasterViewUser(null)} variant="ghost" size="sm" className="text-zinc-500 font-bold">
                ✕ Close
              </Button>
            </div>

            {(masterViewUser.requestedUnpause || Boolean(masterViewUser.unpauseMessage) || Boolean(masterViewUser.requestUnpauseMessage)) && (
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 dark:bg-amber-950/80 border-2 border-amber-500 dark:border-amber-600 text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0 shadow-md">
                    <Clock className="w-6 h-6 animate-pulse" />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white font-extrabold text-[10px] tracking-wide uppercase">
                        ⚠️ ! UNPAUSE REQUEST PENDING
                      </span>
                      <h4 className="text-sm font-extrabold text-amber-900 dark:text-amber-100">
                        Creator Requested to Make Portfolio Live Again
                      </h4>
                    </div>
                    <div className="bg-white/90 dark:bg-zinc-950/90 p-3 rounded-xl border border-amber-300 dark:border-amber-800 space-y-1">
                      <p className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300 uppercase tracking-wide">
                        Message for Master Admin:
                      </p>
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 italic leading-relaxed break-words">
                        "{masterViewUser.unpauseMessage || masterViewUser.requestUnpauseMessage || "Creator requested to review and make portfolio live again."}"
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={async () => {
                    await handleApprovePortfolio(masterViewUser.uid);
                    setMasterViewUser(null);
                  }}
                  className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-5 py-3 rounded-xl shadow-lg shrink-0 flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Approve & Make Live Now</span>
                </Button>
              </div>
            )}

            {/* Embedded Action Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">Current Status:</span>
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border text-emerald-700 dark:text-emerald-300 capitalize">
                  {masterViewUser.portfolioStatus === "approved"
                    ? "Approved & Live"
                    : masterViewUser.portfolioStatus === "pending"
                    ? "Pending Review"
                    : masterViewUser.portfolioStatus === "paused"
                    ? "Paused by Admin"
                    : masterViewUser.portfolioStatus === "paused_by_creator"
                    ? "Paused by Creator"
                    : masterViewUser.portfolioStatus === "rejected"
                    ? "Rejected"
                    : "Not Yet Submitted"}
                </span>
                <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border text-amber-700 dark:text-amber-300">
                  {masterViewUser.isPrivate ? "Private" : "Public"}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {masterViewUser.portfolioStatus === "approved" ? (
                  <Button
                    onClick={async () => {
                      await handlePausePortfolio(masterViewUser.uid);
                      setMasterViewUser(null);
                    }}
                    variant="outline"
                    className="border-orange-300 text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-950 font-extrabold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5"
                  >
                    <PauseCircle className="w-4 h-4 text-orange-600 shrink-0" />
                    <span>Pause Portfolio</span>
                  </Button>
                ) : masterViewUser.portfolioStatus === "pending" ? (
                  <>
                    <Button
                      onClick={async () => {
                        await handleApprovePortfolio(masterViewUser.uid);
                        setMasterViewUser(null);
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2 rounded-xl shadow-xs flex items-center gap-1.5"
                    >
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      <span>Approve & Make Live</span>
                    </Button>
                    <Button
                      onClick={() => {
                        setRejectingUid(masterViewUser.uid);
                        setMasterViewUser(null);
                      }}
                      variant="outline"
                      className="border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 font-extrabold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Reject Portfolio</span>
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={async () => {
                      await handleApprovePortfolio(masterViewUser.uid);
                      setMasterViewUser(null);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2 rounded-xl shadow-xs flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>Approve & Make Live</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Read-Only Portfolio CMS Content Preview */}
            <PortfolioCMS
              targetUid={masterViewUser.uid}
              onSaved={() => {
                fetchAllUsers();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
