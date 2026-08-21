"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export default function PrivacyPage() {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPrivacyContent() {
      try {
        const docSnap = await getDoc(doc(db, "settings", "legal"));
        if (docSnap.exists() && docSnap.data().privacyContent) {
          setContent(docSnap.data().privacyContent);
        }
      } catch (err) {
        console.error("Error fetching privacy content:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchPrivacyContent();
  }, []);

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-extrabold text-zinc-500 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </Link>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-10 shadow-xs space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="p-3 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Privacy Policy
            </h1>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Profolio Data Protection & Privacy Guidelines
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : content ? (
          <div className="prose dark:prose-invert text-xs sm:text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-medium">
            {content}
          </div>
        ) : (
          <div className="space-y-4 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed font-medium">
            <p>
              At Profolio, accessible from https://profolio.saamio.com, one of our main priorities is the privacy of our visitors and registered users.
            </p>
            <p>
              We collect user profile information, such as your display name, email address, profile photos, and portfolio details, exclusively for displaying your public or private developer CV.
            </p>
            <p>
              Your data is stored securely using Google Firebase authentication and database services. You retain full control to set your portfolio to public or private anytime from your dashboard.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
