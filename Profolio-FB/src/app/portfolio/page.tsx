"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import {
  Search,
  User,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Shield,
  Layers,
  Code2,
} from "lucide-react";

interface AuthorPortfolio {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role?: string;
  bio?: string;
  portfolioData?: {
    collegeName?: string;
    whatsappNumber?: string;
    contactEmail?: string;
    githubProfile?: string;
    resumeText?: string;
    skills?: string[];
  };
}

export default function PortfolioDirectoryPage() {
  const [authors, setAuthors] = useState<AuthorPortfolio[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Fetch all creators (authors, co-admins, admins)
  useEffect(() => {
    const q = query(
      collection(db, "users"),
      where("role", "in", ["author", "co-admin", "admin"])
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: AuthorPortfolio[] = snapshot.docs.map((docSnap) => ({
          uid: docSnap.id,
          ...(docSnap.data() as Omit<AuthorPortfolio, "uid">),
        }));
        setAuthors(items);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching creator portfolios:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Filter logic
  const filteredAuthors = authors.filter((author) => {
    const nameMatch = author.displayName
      ?.toLowerCase()
      .includes(searchQuery.toLowerCase());
    const skillsMatch = author.portfolioData?.skills?.some((skill) =>
      skill.toLowerCase().includes(searchQuery.toLowerCase())
    );
    const collegeMatch = author.portfolioData?.collegeName
      ?.toLowerCase()
      .includes(searchQuery.toLowerCase());

    return nameMatch || skillsMatch || collegeMatch;
  });

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* Page Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center space-y-4 max-w-3xl mx-auto"
      >
        <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Creator Network</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
          Explore Creator Portfolios
        </h1>

        <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Discover talented developers, designers, and authors on Saamio. View interactive portfolios, skills, and published projects.
        </p>

        {/* Large Modern Search Bar */}
        <div className="relative pt-4 max-w-2xl mx-auto">
          <Search className="absolute left-4 top-7 w-5 h-5 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by author name, skills (e.g. React, Python), or university..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500/50 text-sm sm:text-base transition-all"
          />
        </div>
      </motion.div>

      {/* Grid of Creator Cards */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredAuthors.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-12 text-center text-zinc-500 dark:text-zinc-400 shadow-xs max-w-md mx-auto">
          <User className="w-12 h-12 mx-auto mb-3 text-zinc-400 opacity-60" />
          <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-200 mb-1">
            No Creators Found
          </h3>
          <p className="text-sm">
            No creators match your search query "{searchQuery}".
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAuthors.map((author, index) => {
            const skills = author.portfolioData?.skills || [];
            const college = author.portfolioData?.collegeName;

            return (
              <motion.div
                key={author.uid}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
                whileHover={{ y: -6, scale: 1.015 }}
                className="group bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-6 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Top Header: Avatar & Role */}
                  <div className="flex items-start justify-between gap-3">
                    {author.photoURL ? (
                      <img
                        src={author.photoURL}
                        alt={author.displayName}
                        className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500/80 shadow-md group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 border-2 border-emerald-500/80 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-extrabold text-xl shadow-md">
                        <User className="w-8 h-8" />
                      </div>
                    )}

                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 capitalize shrink-0">
                      <Shield className="w-3 h-3" />
                      <span>{author.role || "Author"}</span>
                    </span>
                  </div>

                  {/* Name & Bio */}
                  <div>
                    <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {author.displayName}
                    </h3>

                    {college && (
                      <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1">
                        <GraduationCap className="w-3.5 h-3.5" />
                        <span>{college}</span>
                      </p>
                    )}

                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
                      {author.bio || "No public bio provided."}
                    </p>
                  </div>

                  {/* Skills Badges */}
                  {skills.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                        Top Skills
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {skills.slice(0, 3).map((skill, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                          >
                            {skill}
                          </span>
                        ))}
                        {skills.length > 3 && (
                          <span className="text-[10px] text-zinc-400 font-semibold">
                            +{skills.length - 3}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Action Link */}
                <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800/80 mt-6">
                  <Link
                    href={`/portfolio/${author.uid}`}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-all group-hover:bg-emerald-600 group-hover:text-white shadow-xs"
                  >
                    <span>View Portfolio</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
