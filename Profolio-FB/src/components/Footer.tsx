"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Sparkles } from "lucide-react";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

interface HeaderFooterSettings {
  logoText?: string;
  logoTagline?: string;
  copyrightNotice?: string;
  developerCredits?: string;
  developerCreditsUrl?: string;
}

export function Footer() {
  const [hfCms, setHfCms] = useState<HeaderFooterSettings>({
    logoText: "Profolio.",
    copyrightNotice: "© 2026 Profolio. All Rights Reserved.",
    developerCredits: "Powered by Saamio",
    developerCreditsUrl: "https://saamio.com",
  });

  useEffect(() => {
    async function fetchHfCms() {
      try {
        const snap = await getDoc(doc(db, "settings", "header_footer"));
        if (snap.exists()) {
          setHfCms((prev) => ({ ...prev, ...snap.data() }));
        }
      } catch (err) {
        console.error("Error fetching footer CMS:", err);
      }
    }
    fetchHfCms();
  }, []);

  return (
    <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white/50 dark:bg-zinc-950/50 backdrop-blur-md transition-colors mt-auto pt-8 pb-28 sm:pb-28 lg:pb-32 font-sans font-bold">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Brand Info & Powered By Saamio Button */}
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <Link
              href="/"
              className="flex items-center gap-0.5 text-xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 hover:opacity-90 transition-opacity"
            >
              <span>{hfCms.logoText || "Profolio."}</span>
            </Link>

            <div className="h-4 w-px bg-zinc-300 dark:bg-zinc-800 hidden sm:block" />

            {/* Powered by Saamio Clickable Link Button */}
            <a
              href={hfCms.developerCreditsUrl || "https://saamio.com"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 transition-all shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{hfCms.developerCredits || "Powered by Saamio"}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Navigation links */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-bold text-zinc-600 dark:text-zinc-400">
            <Link href="/about" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              About & Detailed Guide
            </Link>
            <Link href="/privacy" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              Terms of Service
            </Link>
            <Link href="/contact" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              Contact Us
            </Link>
          </div>

          {/* Copyright */}
          <div className="text-xs font-bold text-zinc-500 dark:text-zinc-400 text-center md:text-right">
            {hfCms.copyrightNotice || "© 2026 Profolio. All Rights Reserved."}
          </div>
        </div>
      </div>
    </footer>
  );
}
