"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ExternalLink,
  FolderPlus,
  FolderTree,
  UploadCloud,
  Share2,
  Globe,
  Lock,
  CheckCircle2,
  Copy,
  FileText,
  Sparkles,
  HelpCircle,
  Folder,
  ShieldCheck,
  Check,
  AlertTriangle,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatImageUrl, formatEmbedUrl, extractGoogleDriveFileId } from "@/lib/imageUtils";

export default function GoogleDriveGuidePage() {
  const [testUrl, setTestUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const fileId = extractGoogleDriveFileId(testUrl);
  const directCdnUrl = formatImageUrl(testUrl);
  const embedUrl = formatEmbedUrl(testUrl);

  const handleCopyTestUrl = () => {
    if (!testUrl) return;
    navigator.clipboard.writeText(testUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 font-sans font-bold py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Top Header & Navigation */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/dashboard">
              <Button
                variant="outline"
                className="text-xs font-extrabold border-zinc-300 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-2xl flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4 text-emerald-500" />
                <span>Back to Portfolio Builder</span>
              </Button>
            </Link>

            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>100% Free Hosting Guide</span>
            </span>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-3">
              <span>How to Get Google Drive Direct Share Links for Profolio</span>
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Follow this 5-minute organized guide to host your profile photos, credentials, and CV on Google Drive for free.
            </p>
          </div>
        </div>

        {/* Step-by-Step Structured Cards */}
        <div className="space-y-8">
          {/* STEP 1: Open Google Drive */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="w-8 h-8 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 font-extrabold text-sm flex items-center justify-center border border-emerald-300 dark:border-emerald-800 shrink-0">
                1
              </div>
              <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                Step 1: Open Google Drive
              </h2>
            </div>

            <div className="space-y-3 text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <p>
                Open Google Drive in your web browser and sign into your main Google Account.
              </p>

              <div className="pt-2">
                <a
                  href="https://drive.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-all"
                >
                  <Globe className="w-4 h-4" />
                  <span>Go to drive.google.com</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </motion.div>

          {/* STEP 2: Create Master Folder */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="w-8 h-8 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 font-extrabold text-sm flex items-center justify-center border border-emerald-300 dark:border-emerald-800 shrink-0">
                2
              </div>
              <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                Step 2: Create the Master Folder (Profolio)
              </h2>
            </div>

            <div className="space-y-4 text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <p>
                Click the <strong className="text-zinc-900 dark:text-zinc-100">+ New</strong> button on the left sidebar ➔ Click <strong className="text-zinc-900 dark:text-zinc-100">New folder</strong>.
              </p>

              <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 flex items-center gap-3">
                <FolderPlus className="w-6 h-6 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-zinc-500">Folder Name:</p>
                  <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">Profolio</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* STEP 3: Create Dedicated Subfolders */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="w-8 h-8 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 font-extrabold text-sm flex items-center justify-center border border-emerald-300 dark:border-emerald-800 shrink-0">
                3
              </div>
              <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                Step 3: Create 5 Dedicated Subfolders Inside
              </h2>
            </div>

            <p className="text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Open your newly created <strong className="text-zinc-900 dark:text-zinc-100">Profolio</strong> folder and create 5 distinct subfolders inside to keep your assets structured:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
                <Folder className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50">📁 Profile Photo</p>
                  <p className="text-[11px] font-semibold text-zinc-500">For storing avatar photos (PNG / JPEG)</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
                <Folder className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50">📁 Foundational Certificates</p>
                  <p className="text-[11px] font-semibold text-zinc-500">For skill course completion credentials</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
                <Folder className="w-5 h-5 text-amber-500 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50">📁 Achievement Certificates</p>
                  <p className="text-[11px] font-semibold text-zinc-500">For hackathons, awards & honors</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
                <Folder className="w-5 h-5 text-purple-500 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50">📁 Professional Certifications</p>
                  <p className="text-[11px] font-semibold text-zinc-500">For AWS, Cloud & Industry certifications</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3 sm:col-span-2">
                <FileText className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50">📁 Live CV Resume</p>
                  <p className="text-[11px] font-semibold text-zinc-500">For your latest PDF or image Resume/CV</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* STEP 4: Upload Files */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="w-8 h-8 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 font-extrabold text-sm flex items-center justify-center border border-emerald-300 dark:border-emerald-800 shrink-0">
                4
              </div>
              <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                Step 4: Upload Your Files
              </h2>
            </div>

            <div className="space-y-3 text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <p>
                Drag and drop your photo, CV, or certificate files into their respective subfolders inside Google Drive.
              </p>

              <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 flex items-center gap-3">
                <UploadCloud className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Supported formats: PDF documents, PNG, JPG, JPEG, or WEBP images.
                </p>
              </div>
            </div>
          </motion.div>

          {/* STEP 5: Change Access to Anyone with Link */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="bg-white dark:bg-zinc-900 border-2 border-emerald-500/80 rounded-3xl p-6 sm:p-8 shadow-md space-y-5"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-2xl bg-emerald-500 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                  5
                </div>
                <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                  Step 5: Change Access to "Anyone with the link" (CRITICAL)
                </h2>
              </div>
              <span className="text-[10px] font-extrabold px-3 py-1 rounded-full bg-red-100 text-red-700 border border-red-300">
                CRITICAL STEP ⚠️
              </span>
            </div>

            <div className="space-y-4 text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <ol className="space-y-2 list-decimal pl-5">
                <li>Right-click on the file inside Google Drive ➔ Click <strong className="text-zinc-900 dark:text-zinc-100">Share</strong> ➔ <strong className="text-zinc-900 dark:text-zinc-100">Share</strong>.</li>
                <li>Under <strong className="text-zinc-900 dark:text-zinc-100">General access</strong>, change setting from <strong className="text-red-600">Restricted</strong> to <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">Anyone with the link</strong>.</li>
                <li>Ensure the role dropdown on the right is set to <strong className="text-zinc-900 dark:text-zinc-100">Viewer</strong>.</li>
              </ol>

              {/* Simulated Google Drive Share Modal UI */}
              <div className="p-5 rounded-2xl bg-zinc-900 text-white space-y-3 font-sans border border-zinc-700 shadow-inner">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-zinc-200">Google Drive Share Modal Simulation</span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">drive.google.com</span>
                </div>

                <div className="p-3 rounded-xl bg-zinc-800/80 border border-zinc-700 space-y-2">
                  <p className="text-[11px] font-bold text-zinc-400">General Access:</p>
                  <div className="flex items-center justify-between bg-zinc-950 p-2.5 rounded-lg border border-emerald-500/50">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-emerald-400" />
                      <div>
                        <p className="text-xs font-extrabold text-emerald-400">Anyone with the link 🌐</p>
                        <p className="text-[10px] text-zinc-400">Anyone on the internet with this link can view</p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-zinc-200 px-2 py-0.5 bg-zinc-800 rounded">Viewer</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* STEP 6: Copy Link & Paste in Profolio */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.25 }}
            className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="w-8 h-8 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 font-extrabold text-sm flex items-center justify-center border border-emerald-300 dark:border-emerald-800 shrink-0">
                6
              </div>
              <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                Step 6: Copy Link & Paste in Profolio
              </h2>
            </div>

            <div className="space-y-4 text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <p>
                Click <strong className="text-zinc-900 dark:text-zinc-100">Copy link</strong>, return to your Profolio Dashboard, and paste the URL directly into the field.
              </p>

              {/* Interactive Drive Link Tester */}
              <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50">
                    Live Drive Link Tester & Converter Utility
                  </span>
                </div>

                <div className="space-y-2">
                  <input
                    type="url"
                    value={testUrl}
                    onChange={(e) => setTestUrl(e.target.value)}
                    placeholder="Paste your copied Google Drive link here to test (e.g. https://drive.google.com/file/d/1A2B3C.../view)..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold"
                  />

                  {testUrl && (
                    <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs">
                      {fileId ? (
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 space-y-1">
                          <p className="font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>Valid Google Drive File Link Detected!</span>
                          </p>
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 font-mono">
                            Extracted File ID: {fileId}
                          </p>
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 font-mono truncate">
                            Direct Profolio CDN URL: {directCdnUrl}
                          </p>
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800">
                          <p className="font-extrabold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-600" />
                            <span>Standard URL format. Please ensure access is set to "Anyone with the link".</span>
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Back Button */}
        <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <Link href="/dashboard">
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-3 rounded-2xl shadow-md flex items-center gap-2 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Portfolio Builder</span>
            </Button>
          </Link>

          <a href="https://drive.google.com" target="_blank" rel="noopener noreferrer">
            <Button
              variant="outline"
              className="text-xs font-extrabold border-zinc-300 dark:border-zinc-700 flex items-center gap-1.5 rounded-2xl"
            >
              <span>Open Google Drive</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
