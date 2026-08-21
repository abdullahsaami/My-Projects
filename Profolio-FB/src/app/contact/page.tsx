"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Send, ArrowLeft, Sparkles, MessageSquare, HelpCircle, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

interface ContactSettings {
  contactTitle?: string;
  contactSubtitle?: string;
  contactInstructions?: string;
  subjectPlaceholder?: string;
  directEmailNotice?: string;
  recipientEmail?: string;
}

export default function ContactPage() {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [contactCms, setContactCms] = useState<ContactSettings>({
    contactTitle: "Contact Saamio Support",
    contactSubtitle: "Have questions, feedback, or need administrative assistance? Fill out the form below to send an email directly to admin.saamio@gmail.com.",
    contactInstructions: "Fill in your email, subject line, and detailed message below.",
    subjectPlaceholder: "Inquiry regarding portfolio approval / feature...",
    directEmailNotice: "Direct emails are delivered straight to our founder's support inbox.",
    recipientEmail: "admin.saamio@gmail.com",
  });

  useEffect(() => {
    async function fetchContactCms() {
      try {
        const snap = await getDoc(doc(db, "settings", "contact"));
        if (snap.exists()) {
          setContactCms((prev) => ({ ...prev, ...snap.data() }));
        }
      } catch (err) {
        console.error("Error fetching contact CMS:", err);
      }
    }
    fetchContactCms();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !subject.trim() || !message.trim()) {
      toast.error("Please fill in all fields before sending.");
      return;
    }

    const targetEmail = contactCms.recipientEmail?.trim() || "admin.saamio@gmail.com";
    const mailBody = `${message.trim()}\n\n-------------------------------\nSender Email: ${email.trim()}`;
    const mailtoUrl = `mailto:${targetEmail}?subject=${encodeURIComponent(
      subject.trim()
    )}&body=${encodeURIComponent(mailBody)}`;

    toast.success(`Opening native mail client for ${targetEmail}...`);
    window.location.href = mailtoUrl;
  };

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      {/* Back Link */}
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </Link>

      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Get in Touch</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
          {contactCms.contactTitle}
        </h1>

        <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {contactCms.contactSubtitle}
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 sm:p-10 shadow-xs max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Sender Email */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-500" />
              <span>Your Email Address</span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. yourname@example.com"
              className="w-full px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm"
            />
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-500" />
              <span>Subject</span>
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Author Inquiry / Feedback regarding Saamio"
              className="w-full px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm"
            />
          </div>

          {/* Message */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Message
            </label>
            <textarea
              required
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message details here..."
              className="w-full px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm resize-none"
            />
          </div>

          {/* Send Button */}
          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Send Message</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Quick FAQs Section */}
      <div className="max-w-2xl mx-auto space-y-6 pt-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold border border-emerald-300 dark:border-emerald-800">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Before Contacting Us</span>
          </div>
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
            Frequently Asked Questions
          </h2>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Check if your question is answered below or visit our detailed guide.
          </p>
        </div>

        <div className="flex justify-center">
          <Link href="/about">
            <Button variant="outline" className="border-emerald-300 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs py-2 px-5 rounded-xl flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>About & FAQ Page 📖</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
