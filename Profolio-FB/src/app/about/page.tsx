"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Sparkles, 
  Globe, 
  FileText, 
  Search, 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp, 
  HelpCircle, 
  ArrowRight,
  Layers
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

interface FaqItem {
  question: string;
  answer: string;
}

interface AboutPageCmsData {
  heroTitle?: string;
  heroSubtitle?: string;
  overviewTitle?: string;
  overviewText?: string;
  faqs?: FaqItem[];
}

const DEFAULT_FAQS: FaqItem[] = [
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
    answer: "You can easily convert any Google Drive share link into a direct CDN image link using our built-in automatic formatter or by following our step-by-step guide. Click the 'Google Drive Link Guide 📖' button above for the complete visual walkthrough."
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
  },
  {
    question: "How do I customize my personal social links and contact icons?",
    answer: "In your Profile Builder CMS -> Section 1 (Personal Details), you can add custom social media URLs including LinkedIn, GitHub, X (Twitter), YouTube, Instagram, and personal website links."
  },
  {
    question: "How do I feature my foundational certificates or achievements?",
    answer: "Profolio includes 3 dedicated certification sections: Learning Foundational Certificates, Achievements & Recognitions, and Professional Industry Credentials. Each entry supports title, issuer, issue date, credential ID, and direct verification links."
  },
  {
    question: "What is the difference between Public, Private, and Featured account status?",
    answer: "Public accounts appear in the Explore Talent Directory. Private accounts can only be accessed via direct link. Featured accounts are highlighted at the top of the homepage and directory leaderboard by Master Admin approval."
  },
  {
    question: "How does the dynamic CV layout toggle work for visitors?",
    answer: "Visitors on your profile can toggle between Interactive Portfolio View (with live website previews and rich cards) and CV View Mode (a compact, printable layout optimized for recruitment)."
  },
  {
    question: "Can I add custom skills or spoken languages to my profile?",
    answer: "Yes! Section 3 allows you to tag your primary technical stack, software engineering languages, design tools, and spoken languages with proficiency levels."
  },
  {
    question: "How does the draft auto-save feature work?",
    answer: "As you build or edit your portfolio, Profolio automatically saves your progress in real-time in the background without disturbing your workflow."
  },
  {
    question: "What should I do if a project live preview link is blocked by X-Frame-Options?",
    answer: "Some external websites restrict iframe embedding. You can convert Google Drive files using our direct link guide or provide a direct external link button for seamless opening."
  },
  {
    question: "Can I list pricing or hourly rates for my freelance services?",
    answer: "Yes! Under Section 4 (Services Offered), you can list service titles, detailed descriptions, estimated delivery turnaround, and starting rates (e.g. $50/hr or $500 project basis)."
  },
  {
    question: "How do I delete or temporarily pause my account?",
    answer: "You can temporarily pause your portfolio from your profile header anytime. If you wish to delete your account, visit Settings -> Danger Zone to initiate self-deletion."
  },
  {
    question: "Who can I contact if I need help with my account or custom domain?",
    answer: "Visit our Contact Page or email admin.saamio@gmail.com. Our support team responds promptly to help with portfolio approvals and account settings."
  }
];

export default function AboutPage() {
  const [cms, setCms] = useState<AboutPageCmsData>({
    heroTitle: "Everything You Need to Know About Profolio",
    heroSubtitle: "Discover the ultimate platform for building interactive portfolios, generating professional CVs, and showcasing creative talent.",
    overviewTitle: "Crafted for Excellence & Professional Discovery",
    overviewText: "Profolio empowers professionals, developers, and creators to stand out in the digital landscape. From real-time website previews to verified academic credentials, Profolio bridges the gap between talent and opportunity.",
    faqs: DEFAULT_FAQS
  });

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    async function fetchCms() {
      try {
        const snap = await getDoc(doc(db, "settings", "about_page_cms"));
        if (snap.exists()) {
          const data = snap.data() as AboutPageCmsData;
          setCms((prev) => ({
            ...prev,
            ...data,
            faqs: data.faqs && data.faqs.length > 0 ? data.faqs : DEFAULT_FAQS
          }));
        }
      } catch (err) {
        console.error("Error fetching About Page CMS:", err);
      }
    }
    fetchCms();
  }, []);

  const toggleFaq = (idx: number) => {
    setOpenFaqIndex(openFaqIndex === idx ? null : idx);
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12 font-sans font-bold pb-32">
      {/* 1. HERO HEADER SECTION */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-700 to-zinc-900 text-white p-8 sm:p-12 shadow-2xl space-y-6 text-center sm:text-left">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-extrabold text-emerald-200">
          <Sparkles className="w-4 h-4 text-emerald-300" />
          <span>Platform Overview & Comprehensive Guide</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl leading-tight">
          {cms.heroTitle}
        </h1>

        <p className="text-sm sm:text-base font-medium text-zinc-200 max-w-2xl leading-relaxed">
          {cms.heroSubtitle}
        </p>

        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2">
          <Link href="/portfolios">
            <Button className="bg-white text-emerald-800 hover:bg-emerald-50 font-extrabold text-xs py-3 px-6 rounded-2xl shadow-lg flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600" />
              <span>Explore Talent Directory</span>
            </Button>
          </Link>

          <Link href="/guide/google-drive-link">
            <Button variant="outline" className="border-amber-300/60 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20 font-extrabold text-xs py-3 px-6 rounded-2xl flex items-center gap-2 border">
              <FileText className="w-4 h-4 text-amber-300" />
              <span>Google Drive Link Guide 📖</span>
            </Button>
          </Link>

          <Link href="/dashboard">
            <Button variant="outline" className="border-white/40 text-white hover:bg-white/10 font-extrabold text-xs py-3 px-6 rounded-2xl flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-300" />
              <span>Build Your Portfolio</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. CORE PLATFORM CAPABILITIES GRID */}
      <div className="space-y-6">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">
            {cms.overviewTitle}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {cms.overviewText}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
          {/* Card 1 */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 shadow-xs space-y-4 hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 w-max border border-emerald-200 dark:border-emerald-800">
                <Globe className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                Interactive Website Previews
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Embed live, interactive iFrame website previews right into your project cards. Visitors can browse and test your live web applications without leaving your profile.
              </p>
            </div>
            <div className="pt-2 text-[11px] font-extrabold text-emerald-600 flex items-center gap-1">
              <span>Interactive Previews</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 shadow-xs space-y-4 hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 w-max border border-teal-200 dark:border-teal-800">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                Dynamic CV & Resume Engine
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Organize high school marks, university degrees, company roles, and professional achievements into clean, collapsible timeline cards.
              </p>
            </div>
            <div className="pt-2 text-[11px] font-extrabold text-teal-600 flex items-center gap-1">
              <span>Auto-Formatted Timelines</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 shadow-xs space-y-4 hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 w-max border border-purple-200 dark:border-purple-800">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                Location & Skill Directory Search
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Filter creators globally by city, country, specialized technical stack, or service availability. Connect directly with creators for paid orders.
              </p>
            </div>
            <div className="pt-2 text-[11px] font-extrabold text-purple-600 flex items-center gap-1">
              <span>Global Talent Search</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 4 */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 shadow-xs space-y-4 hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 w-max border border-amber-200 dark:border-amber-800">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                Admin Master Governance
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Our Master Admin Control Center ensures verified submission quality, account security, spreadsheet data exports, and instant unpause approval workflows.
              </p>
            </div>
            <div className="pt-2 text-[11px] font-extrabold text-amber-600 flex items-center gap-1">
              <span>Verified Quality</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. STEP-BY-STEP USER WALKTHROUGH */}
      <div className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-6 sm:p-10 space-y-8 shadow-xs">
        <div className="space-y-2 text-center sm:text-left">
          <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center justify-center sm:justify-start gap-2">
            <Layers className="w-6 h-6 text-emerald-500" />
            <span>How to Build & Launch Your Profolio</span>
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-zinc-500 dark:text-zinc-400">
            Follow these 5 simple steps to set up your profile and showcase your achievements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2 text-center sm:text-left">
            <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold flex items-center justify-center mx-auto sm:mx-0">1</span>
            <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">Sign In</h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Login securely with Google in one click.</p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2 text-center sm:text-left">
            <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold flex items-center justify-center mx-auto sm:mx-0">2</span>
            <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">Fill Details</h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Add education, experience, projects & services.</p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2 text-center sm:text-left">
            <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold flex items-center justify-center mx-auto sm:mx-0">3</span>
            <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">Rearrange</h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Drag & drop sections to customize your layout.</p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2 text-center sm:text-left">
            <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold flex items-center justify-center mx-auto sm:mx-0">4</span>
            <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">Submit Live</h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Submit for review and get your custom live link.</p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2 text-center sm:text-left">
            <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold flex items-center justify-center mx-auto sm:mx-0">5</span>
            <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">Get Orders</h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Receive likes & direct service inquiries.</p>
          </div>
        </div>
      </div>

      {/* 4. FREQUENTLY ASKED QUESTIONS (FAQ) ACCORDION */}
      <div className="space-y-6 pt-4">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold border border-emerald-300 dark:border-emerald-800">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Got Questions? We Have Answers</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-zinc-500 dark:text-zinc-400">
            Everything you need to know about Profolio, account security, and creator tools.
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-3">
          {cms.faqs?.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-2xs transition-all"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-extrabold text-sm text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-950/60 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <HelpCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{faq.question}</span>
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed border-t border-zinc-100 dark:border-zinc-800/60 whitespace-pre-line">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
