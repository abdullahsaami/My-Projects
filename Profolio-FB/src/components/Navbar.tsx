"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  Mail,
  User as UserIcon,
  Shield,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { doc, getDoc } from "firebase/firestore";
import { ThemeToggle } from "@/components/ThemeToggle";
import { formatImageUrl } from "@/lib/imageUtils";
import { motion } from "framer-motion";

export function Navbar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [userRole, setUserRole] = React.useState<string | null>(null);
  const [customPhoto, setCustomPhoto] = React.useState<string | null>(null);

  const navLinks = [
    { name: "Home", href: "/", icon: Home },
    { name: "Explore", href: "/portfolios", icon: Compass },
    { name: "Contact", href: "/contact", icon: Mail },
    { name: "Profile", href: "/dashboard", icon: UserIcon },
  ];

  // Fetch user details & role
  React.useEffect(() => {
    async function fetchUserData() {
      if (!user) {
        setUserRole(null);
        setCustomPhoto(null);
        return;
      }
      try {
        const userRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(userRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserRole(data.role || "user");
          const photoOverride = data.customPhotoURL || data.portfolioData?.customPhotoURL;
          setCustomPhoto(photoOverride || null);
        } else {
          setUserRole("user");
        }
      } catch (err) {
        console.error("Error fetching user role in Navbar:", err);
      }
    }
    fetchUserData();
  }, [user]);

  const ALLOWED_ADMIN_EMAILS = ["abdullahone2006@gmail.com", "admin.saamio@gmail.com"];
  const activePhoto = formatImageUrl(customPhoto || user?.photoURL);
  const userEmail = (user?.email || "").toLowerCase().trim();
  const isAdmin = ALLOWED_ADMIN_EMAILS.includes(userEmail);

  return (
    <>
      {/* Top Header Bar - Streamlined Header with Logo & Theme Toggle Only */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200/50 dark:border-zinc-800/50 bg-white/40 dark:bg-zinc-950/40 backdrop-blur-xl transition-colors font-sans font-bold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link
              href="/"
              className="flex items-center gap-0.5 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 hover:opacity-90 transition-opacity"
            >
              <span>Profolio</span>
              <span className="text-emerald-500 font-extrabold text-3xl leading-none">.</span>
            </Link>

            {/* Right Top Actions - Admin Badge & Theme Toggle */}
            <div className="flex items-center space-x-3">
              {isAdmin && (
                <Link href="/admin">
                  <span className="text-[11px] font-extrabold px-3 py-1.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800 flex items-center gap-1.5 shadow-2xs">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Admin Control</span>
                  </span>
                </Link>
              )}

              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Universal Bottom Floating Navigation Bar (iOS Glassmorphism & Liquid Sliding Pill) */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-lg w-[92%] sm:w-auto min-w-[320px] rounded-full bg-white/40 dark:bg-zinc-900/50 backdrop-blur-2xl border border-white/40 dark:border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.25)] px-4 py-2.5 flex items-center justify-around gap-2 font-sans font-bold">
        {navLinks.map((link) => {
          const isActive = pathname === link.href;
          const Icon = link.icon;

          return (
            <Link
              key={link.name}
              href={link.href}
              className="relative px-3.5 py-1.5 flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-xs font-extrabold transition-colors z-10 select-none"
            >
              {isActive && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute inset-0 bg-emerald-500/20 dark:bg-emerald-500/30 border border-emerald-500/40 rounded-full z-[-1] shadow-xs"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}

              {link.name === "Profile" && activePhoto ? (
                <div className="w-5 h-5 rounded-full overflow-hidden border border-emerald-500 shrink-0">
                  <img src={activePhoto} alt="Profile" className="w-full h-full object-cover" />
                </div>
              ) : (
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-500 dark:text-zinc-400"
                  }`}
                />
              )}

              <span
                className={`${
                  isActive
                    ? "text-zinc-900 dark:text-zinc-50 font-extrabold"
                    : "text-zinc-600 dark:text-zinc-400 font-bold hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                {link.name}
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
