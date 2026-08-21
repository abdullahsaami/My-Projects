"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { doc, getDoc, updateDoc, serverTimestamp, collection, getDocs } from "firebase/firestore";
import { formatImageUrl } from "@/lib/imageUtils";
import {
  Briefcase,
  GraduationCap,
  Award,
  Globe,
  Lock,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Trash2,
  CheckCircle,
  HelpCircle,
  Clock,
  Sparkles,
  School,
  Calculator,
  UserCheck,
  UserX,
  UploadCloud,
  FileText,
  BookOpen,
  Trophy,
  ArrowUp,
  ArrowDown,
  Layers,
  Wrench,
  Heart,
  Code2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";
import Link from "next/link";

const GoogleDriveHelpLink = () => (
  <Link
    href="/guide/google-drive-link"
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer mt-1.5"
  >
    <HelpCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
    <span>❓ How to get this link?</span>
  </Link>
);

export interface PrimarySchoolEntry {
  id: string;
  schoolName: string;
  gradeRange: string;
  category: "Primary School" | "Middle School";
  yearsAttended: string;
  city: string;
  country: string;
  isVisible?: boolean;
}

export interface SubjectMarkEntry {
  id: string;
  subjectName: string;
  maxMarks: string;
  marksObtained: string;
}

export interface SemesterSgpaEntry {
  id: string;
  semesterName: string;
  sgpa: string;
}

export interface DegreeEntry {
  id: string;
  degreeName: string;
  institutionName?: string;
  status: "Enrolled Student" | "Graduated / Completed" | string;
  courseDuration?: string;
  currentYear?: string;
  completionYear?: string;
  overallCgpa?: string;
  semesters?: SemesterSgpaEntry[];
  city?: string;
  country?: string;
  isVisible?: boolean;
}

export interface ServiceOfferedEntry {
  id: string;
  title: string;
  description: string;
  priceRate?: string;
  isOpenToOrders?: boolean;
  isVisible?: boolean;
}

export interface WorkExperienceEntry {
  id: string;
  companyName: string;
  roleTitle: string;
  duration: string;
  description: string;
  isVisible?: boolean;
}

export interface CustomProjectEntry {
  id: string;
  title: string;
  description: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  technologies?: string;
  isVisible?: boolean;
}

export interface CertificationEntry {
  id: string;
  title: string;
  issuer: string;
  credentialUrl?: string;
  certificateImageUrl?: string;
  isVisible?: boolean;
}

export interface LanguageEntry {
  id: string;
  languageName: string;
  fluency: string;
  isVisible?: boolean;
}

export interface MainSectionOrderItem {
  id: string;
  name: string;
}

export const DEFAULT_MAIN_SECTIONS: MainSectionOrderItem[] = [
  { id: "academic", name: "Academic Qualifications Timeline" },
  { id: "experience", name: "Work Experience Timeline" },
  { id: "projects", name: "Featured Projects Grid" },
  { id: "services", name: "Services Offered & Pricing" },
  { id: "learningCerts", name: "Learning Foundational Certificates" },
  { id: "achievementCerts", name: "Achievements Certificates" },
  { id: "professionalCerts", name: "Professional Certifications" },
  { id: "skills", name: "Technical Skills, Hobbies & Languages" },
];

export const categorizeSchoolGrade = (gradeRange?: string): "Primary School" | "Middle School" => {
  if (!gradeRange) return "Primary School";
  const nums = gradeRange.match(/\d+/g);
  if (nums && nums.length > 0) {
    const endGrade = parseInt(nums[nums.length - 1], 10);
    if (endGrade >= 6) return "Middle School";
  }
  return "Primary School";
};

export const getMaxAllowedSemesters = (status: string, currentYear?: string, courseDuration?: string): number => {
  const durationYears = courseDuration ? parseInt(courseDuration[0], 10) || 4 : 4;
  const maxPossible = durationYears * 2;

  if (status === "Graduated / Completed") return maxPossible;

  if (currentYear) {
    const yearNum = parseInt(currentYear[0], 10) || 1;
    return Math.min(yearNum * 2, maxPossible);
  }

  return 2;
};

interface PortfolioCMSProps {
  targetUid?: string;
  onSaved?: () => void;
  onPhotoChange?: (url: string) => void;
}

export function PortfolioCMS({ targetUid, onSaved, onPhotoChange }: PortfolioCMSProps) {
  const { user } = useAuth();
  const activeUid = targetUid || user?.uid;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [portfolioStatus, setPortfolioStatus] = useState<string>("draft");
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // SECTION REARRANGER STATE
  const [mainSections, setMainSections] = useState<MainSectionOrderItem[]>(DEFAULT_MAIN_SECTIONS);

  // Form Fields State
  const [displayName, setDisplayName] = useState("");
  const [headline, setHeadline] = useState("");
  const [customPhotoURL, setCustomPhotoURL] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [isPrivate, setIsPrivate] = useState(true);
  const [availableForWork, setAvailableForWork] = useState(true);

  // Real-Time Auto Save & Field Visibility Flags State
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved">("saved");
  const [isHighSchoolVisible, setIsHighSchoolVisible] = useState(true);
  const [isPreUniversityVisible, setIsPreUniversityVisible] = useState(true);
  const [isBioVisible, setIsBioVisible] = useState(true);
  const [isHeadlineVisible, setIsHeadlineVisible] = useState(true);
  const [isLocationVisible, setIsLocationVisible] = useState(true);
  const [isResumeVisible, setIsResumeVisible] = useState(true);
  const [isContactVisible, setIsContactVisible] = useState(true);

  // Social & Contact
  const [contactEmail, setContactEmail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [twitterUrl, setTwitterUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");

  // Academic Timeline State
  const [primarySchools, setPrimarySchools] = useState<PrimarySchoolEntry[]>([]);

  // 10th High School & Subjects Marks Breakdown
  const [highSchoolName, setHighSchoolName] = useState("");
  const [highSchoolYear, setHighSchoolYear] = useState("");
  const [grade10Marks, setGrade10Marks] = useState("");
  const [highSchoolCity, setHighSchoolCity] = useState("Bangalore");
  const [highSchoolCountry, setHighSchoolCountry] = useState("India");
  const [grade10Subjects, setGrade10Subjects] = useState<SubjectMarkEntry[]>([]);

  // 12th Pre-University & Subjects Marks Breakdown
  const [preUniversityName, setPreUniversityName] = useState("");
  const [preUniversityYear, setPreUniversityYear] = useState("");
  const [grade12Marks, setGrade12Marks] = useState("");
  const [preUniversityCity, setPreUniversityCity] = useState("Bangalore");
  const [preUniversityCountry, setPreUniversityCountry] = useState("India");
  const [grade12Subjects, setGrade12Subjects] = useState<SubjectMarkEntry[]>([]);

  // Degrees
  const [degrees, setDegrees] = useState<DegreeEntry[]>([]);

  // Services, Skills & Experience
  const [servicesOffered, setServicesOffered] = useState<ServiceOfferedEntry[]>([]);
  const [technicalSkills, setTechnicalSkills] = useState("");
  const [otherSkills, setOtherSkills] = useState("");
  const [hobbies, setHobbies] = useState("");
  const [spokenLanguages, setSpokenLanguages] = useState<LanguageEntry[]>([]);
  const [experiences, setExperiences] = useState<WorkExperienceEntry[]>([]);
  const [customProjects, setCustomProjects] = useState<CustomProjectEntry[]>([]);

  // 3 Distinct Certificate Sections
  const [learningCertifications, setLearningCertifications] = useState<CertificationEntry[]>([]);
  const [achievementCertifications, setAchievementCertifications] = useState<CertificationEntry[]>([]);
  const [professionalCertifications, setProfessionalCertifications] = useState<CertificationEntry[]>([]);

  const [isDeclared, setIsDeclared] = useState(false);
  const [showPrivacyConfirmModal, setShowPrivacyConfirmModal] = useState(false);
  const [showPauseLiveConfirmModal, setShowPauseLiveConfirmModal] = useState(false);
  const [showAdminPauseRequestModal, setShowAdminPauseRequestModal] = useState(false);
  const [unpauseMessageText, setUnpauseMessageText] = useState("");
  const [sendingUnpauseRequest, setSendingUnpauseRequest] = useState(false);

  // Section Collapse/Expand State for All 9 Sections
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    sec1: false, // Basic Profile (expand default)
    sec2: true,  // Academic Qualifications (collapsed default)
    sec3: true,  // Technical & Soft Skills (collapsed default)
    sec4: true,  // Services Offered (collapsed default)
    sec5: true,  // Work Experience (collapsed default)
    sec6: true,  // Featured Projects (collapsed default)
    sec7: true,  // Foundational Certs (collapsed default)
    sec8: true,  // Achievements Certs (collapsed default)
    sec9: true,  // Professional Certs (collapsed default)
  });

  const toggleSectionCollapse = (secKey: string) => {
    setCollapsedSections((prev) => ({ ...prev, [secKey]: !prev[secKey] }));
  };

  const handleSendUnpauseRequest = async () => {
    const activeUserUid = targetUid || user?.uid;
    if (!activeUserUid) return;
    setSendingUnpauseRequest(true);
    try {
      const uRef = doc(db, "users", activeUserUid);
      const msg = unpauseMessageText.trim() || "Creator requested to make portfolio live again.";
      await updateDoc(uRef, {
        requestedUnpause: true,
        unpauseMessage: msg,
        requestUnpauseMessage: msg,
        unpauseRequestedAt: serverTimestamp(),
      });
      toast.success("Unpause request & message sent to Admin!");
      setShowAdminPauseRequestModal(false);
      setUnpauseMessageText("");
    } catch (err) {
      console.error("Error sending unpause request:", err);
      toast.error("Failed to send request to Admin.");
    } finally {
      setSendingUnpauseRequest(false);
    }
  };

  // Liked Portfolios State
  const [likedPortfoliosList, setLikedPortfoliosList] = useState<any[]>([]);

  useEffect(() => {
    async function fetchLikedPortfolios() {
      const activeUserUid = targetUid || user?.uid;
      if (!activeUserUid) return;
      try {
        const likesSnap = await getDocs(collection(db, "users", activeUserUid, "user_likes"));
        const targetUids = likesSnap.docs.map((d) => d.data().targetUid || d.id);
        if (targetUids.length === 0) {
          setLikedPortfoliosList([]);
          return;
        }
        const profiles: any[] = [];
        for (const tid of targetUids) {
          const uDoc = await getDoc(doc(db, "users", tid));
          if (uDoc.exists()) {
            profiles.push({ uid: uDoc.id, ...uDoc.data() });
          }
        }
        setLikedPortfoliosList(profiles);
      } catch (err) {
        console.error("Error fetching liked portfolios:", err);
      }
    }
    fetchLikedPortfolios();
  }, [targetUid, user]);

  // Deletion Confirmation Modal State for All Portfolio Elements
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<{
    type: "primarySchool" | "10thSubject" | "12thSubject" | "degree" | "semester" | "service" | "experience" | "project" | "learningCert" | "achievementCert" | "professionalCert" | "language";
    id: string;
    degreeId?: string;
    name?: string;
  } | null>(null);

  const handleExecuteConfirmedDeletion = () => {
    if (!deleteConfirmTarget) return;
    const { type, id, degreeId } = deleteConfirmTarget;

    switch (type) {
      case "primarySchool":
        setPrimarySchools((prev) => prev.filter((s) => s.id !== id));
        break;
      case "10thSubject":
        setGrade10Subjects((prev) => prev.filter((s) => s.id !== id));
        break;
      case "12thSubject":
        setGrade12Subjects((prev) => prev.filter((s) => s.id !== id));
        break;
      case "degree":
        setDegrees((prev) => prev.filter((d) => d.id !== id));
        break;
      case "semester":
        if (degreeId) {
          setDegrees((prev) =>
            prev.map((d) => (d.id === degreeId ? { ...d, semesters: (d.semesters || []).filter((s) => s.id !== id) } : d))
          );
        }
        break;
      case "service":
        setServicesOffered((prev) => prev.filter((s) => s.id !== id));
        break;
      case "experience":
        setExperiences((prev) => prev.filter((e) => e.id !== id));
        break;
      case "project":
        setCustomProjects((prev) => prev.filter((p) => p.id !== id));
        break;
      case "learningCert":
        setLearningCertifications((prev) => prev.filter((c) => c.id !== id));
        break;
      case "achievementCert":
        setAchievementCertifications((prev) => prev.filter((c) => c.id !== id));
        break;
      case "professionalCert":
        setProfessionalCertifications((prev) => prev.filter((c) => c.id !== id));
        break;
      case "language":
        setSpokenLanguages((prev) => prev.filter((l) => l.id !== id));
        break;
    }

    setDeleteConfirmTarget(null);
    toast.success("Entry removed successfully.");
  };

  // Load existing user portfolio data
  useEffect(() => {
    async function loadPortfolio() {
      if (!activeUid) return;
      try {
        const userRef = doc(db, "users", activeUid);
        const docSnap = await getDoc(userRef);

        if (docSnap.exists()) {
          const data = docSnap.data().portfolioData || {};
          const rootData = docSnap.data();

          setPortfolioStatus(rootData.portfolioStatus || "draft");
          setDisplayName(rootData.displayName || user?.displayName || "");
          setCustomPhotoURL(data.customPhotoURL || rootData.customPhotoURL || "");
          setHeadline(data.headline || "");
          setLocation(data.location || "");
          setBio(data.bio || rootData.bio || "");
          setResumeUrl(data.resumeUrl || "");
          setIsPrivate(rootData.isPrivate ?? data.isPrivate ?? true);
          setAvailableForWork(data.availableForWork ?? true);

          setContactEmail(data.contactEmail || rootData.email || "");
          setWhatsappNumber(data.whatsappNumber || "");

          const socials = data.socialLinks || rootData.socialLinks || {};
          setGithubUrl(data.githubUrl || socials.github || "");
          setLinkedinUrl(data.linkedinUrl || socials.linkedin || "");
          setTwitterUrl(data.twitterUrl || socials.twitter || "");
          setInstagramUrl(data.instagramUrl || socials.instagram || "");
          setFacebookUrl(data.facebookUrl || socials.facebook || "");

          // Load field & section visibility preferences from Firestore
          setIsHighSchoolVisible(data.isHighSchoolVisible !== false);
          setIsPreUniversityVisible(data.isPreUniversityVisible !== false);
          setIsBioVisible(data.isBioVisible !== false);
          setIsHeadlineVisible(data.isHeadlineVisible !== false);
          setIsLocationVisible(data.isLocationVisible !== false);
          setIsResumeVisible(data.isResumeVisible !== false);
          setIsContactVisible(data.isContactVisible !== false);

          // Load main section display order
          if (data.mainSectionOrder && Array.isArray(data.mainSectionOrder)) {
            const reordered = data.mainSectionOrder
              .map((id: string) => DEFAULT_MAIN_SECTIONS.find((s) => s.id === id))
              .filter(Boolean) as MainSectionOrderItem[];
            if (reordered.length > 0) setMainSections(reordered);
          }

          setPrimarySchools(data.primarySchools || []);
          setHighSchoolName(data.highSchoolName || "");
          setHighSchoolYear(data.highSchoolYear || "");
          setGrade10Marks(data.grade10Marks || "");
          setHighSchoolCity(data.highSchoolCity || "Bangalore");
          setHighSchoolCountry(data.highSchoolCountry || "India");
          setGrade10Subjects(data.grade10Subjects || []);

          setPreUniversityName(data.preUniversityName || "");
          setPreUniversityYear(data.preUniversityYear || "");
          setGrade12Marks(data.grade12Marks || "");
          setPreUniversityCity(data.preUniversityCity || "Bangalore");
          setPreUniversityCountry(data.preUniversityCountry || "India");
          setGrade12Subjects(data.grade12Subjects || []);

          setDegrees(
            (data.degrees || []).map((d: any) => ({
              ...d,
              status: d.status === "Student" ? "Enrolled Student" : d.status || "Enrolled Student",
              courseDuration: d.courseDuration || "4 Years",
              currentYear: d.currentYear || "1st Year",
            }))
          );

          setServicesOffered(
            (data.servicesOffered || []).map((s: any) => ({
              ...s,
              isOpenToOrders: s.isOpenToOrders ?? true,
            }))
          );

          setTechnicalSkills(
            data.technicalSkills
              ? Array.isArray(data.technicalSkills)
                ? data.technicalSkills.join(", ")
                : data.technicalSkills
              : data.skills && Array.isArray(data.skills)
              ? data.skills.join(", ")
              : data.skills || ""
          );

          setOtherSkills(
            data.otherSkills
              ? Array.isArray(data.otherSkills)
                ? data.otherSkills.join(", ")
                : data.otherSkills
              : ""
          );

          setHobbies(data.hobbies || "");
          setSpokenLanguages(data.spokenLanguages || []);
          setExperiences(data.experiences || []);
          setCustomProjects(data.customProjects || []);

          setLearningCertifications(data.learningCertifications || data.certifications || []);
          setAchievementCertifications(data.achievementCertifications || []);
          setProfessionalCertifications(data.professionalCertifications || []);
        }
      } catch (err) {
        console.error("Error loading portfolio data:", err);
        toast.error("Failed to load portfolio data.");
      } finally {
        setLoading(false);
      }
    }
    loadPortfolio();
  }, [activeUid]);

  const [builderCms, setBuilderCms] = useState<{
    declarationText?: string;
    builderHeaderTitle?: string;
    personalSectionTitle?: string;
    academicSectionTitle?: string;
    skillsSectionTitle?: string;
    servicesSectionTitle?: string;
    projectsSectionTitle?: string;
    experienceSectionTitle?: string;
    certificatesSectionTitle?: string;
    learningCertsTitle?: string;
    achievementCertsTitle?: string;
    professionalCertsTitle?: string;
    likedPortfoliosTitle?: string;
  }>({});

  useEffect(() => {
    async function fetchBuilderCms() {
      try {
        const snap = await getDoc(doc(db, "settings", "builder"));
        if (snap.exists()) {
          setBuilderCms(snap.data());
        }
      } catch (err) {
        console.error("Error fetching builder CMS:", err);
      }
    }
    fetchBuilderCms();
  }, []);

  // Generic state array move helpers for full creator drag/rearrange control
  const moveItemUp = <T,>(list: T[], setList: React.Dispatch<React.SetStateAction<T[]>>, index: number) => {
    if (index <= 0) return;
    const newList = [...list];
    const temp = newList[index - 1];
    newList[index - 1] = newList[index];
    newList[index] = temp;
    setList(newList);
  };

  const moveItemDown = <T,>(list: T[], setList: React.Dispatch<React.SetStateAction<T[]>>, index: number) => {
    if (index >= list.length - 1) return;
    const newList = [...list];
    const temp = newList[index + 1];
    newList[index + 1] = newList[index];
    newList[index] = temp;
    setList(newList);
  };

  const handlePhotoUrlInputChange = (url: string) => {
    setCustomPhotoURL(url);
    if (onPhotoChange) onPhotoChange(url);
  };

  const getLastEndYearFromSchools = (): number => {
    if (primarySchools.length > 0) {
      const lastPs = primarySchools[primarySchools.length - 1];
      if (lastPs.yearsAttended) {
        const parts = lastPs.yearsAttended.split("-");
        if (parts.length > 1) {
          const parsed = parseInt(parts[1].trim(), 10);
          if (!isNaN(parsed)) return parsed;
        }
      }
    }
    return 2018;
  };

  const handleAddPrimarySchool = () => {
    const lastYear = getLastEndYearFromSchools();
    const nextStartYear = lastYear;
    const nextEndYear = nextStartYear + 4;

    setPrimarySchools((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        schoolName: "",
        gradeRange: prev.length === 0 ? "1st to 5th Grade" : "6th to 9th Grade",
        category: prev.length === 0 ? "Primary School" : "Middle School",
        yearsAttended: `${nextStartYear} - ${nextEndYear}`,
        city: "Bangalore",
        country: "India",
      },
    ]);
  };

  const handleRemovePrimarySchool = (id: string) => setPrimarySchools((prev) => prev.filter((p) => p.id !== id));
  const handlePrimarySchoolChange = (id: string, field: keyof PrimarySchoolEntry, value: string) => {
    setPrimarySchools((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const updated = { ...p, [field]: value };
          if (field === "gradeRange") {
            updated.category = categorizeSchoolGrade(value);
          }
          return updated;
        }
        return p;
      })
    );
  };

  // 10th & 12th Marks Calculator
  const handleCalculate10thMarks = () => {
    if (grade10Subjects.length === 0) {
      toast.error("Please add at least one subject to calculate.");
      return;
    }
    let totalMax = 0;
    let totalObtained = 0;
    grade10Subjects.forEach((sub) => {
      totalMax += parseFloat(sub.maxMarks) || 0;
      totalObtained += parseFloat(sub.marksObtained) || 0;
    });
    if (totalMax === 0) return toast.error("Max marks sum cannot be zero.");
    const percentage = ((totalObtained / totalMax) * 100).toFixed(2);
    const resultStr = `${totalObtained} / ${totalMax} (${percentage}%)`;
    setGrade10Marks(resultStr);
    toast.success(`Calculated 10th Marks: ${resultStr}`);
  };

  const handleCalculate12thMarks = () => {
    if (grade12Subjects.length === 0) {
      toast.error("Please add at least one subject to calculate.");
      return;
    }
    let totalMax = 0;
    let totalObtained = 0;
    grade12Subjects.forEach((sub) => {
      totalMax += parseFloat(sub.maxMarks) || 0;
      totalObtained += parseFloat(sub.marksObtained) || 0;
    });
    if (totalMax === 0) return toast.error("Max marks sum cannot be zero.");
    const percentage = ((totalObtained / totalMax) * 100).toFixed(2);
    const resultStr = `${totalObtained} / ${totalMax} (${percentage}%)`;
    setGrade12Marks(resultStr);
    toast.success(`Calculated 12th Marks: ${resultStr}`);
  };

  // Subjects Handlers
  const handleAdd10thSubject = () => setGrade10Subjects((prev) => [...prev, { id: Date.now().toString(), subjectName: "", maxMarks: "100", marksObtained: "" }]);
  const handleRemove10thSubject = (id: string) => setGrade10Subjects((prev) => prev.filter((s) => s.id !== id));
  const handle10thSubjectChange = (id: string, field: keyof SubjectMarkEntry, value: string) => setGrade10Subjects((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));

  const handleAdd12thSubject = () => setGrade12Subjects((prev) => [...prev, { id: Date.now().toString(), subjectName: "", maxMarks: "100", marksObtained: "" }]);
  const handleRemove12thSubject = (id: string) => setGrade12Subjects((prev) => prev.filter((s) => s.id !== id));
  const handle12thSubjectChange = (id: string, field: keyof SubjectMarkEntry, value: string) => setGrade12Subjects((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));

  // Degree Handlers
  const handleAddDegree = () =>
    setDegrees((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        degreeName: "",
        institutionName: "",
        status: "Enrolled Student",
        courseDuration: "4 Years",
        currentYear: "1st Year",
        completionYear: "",
        overallCgpa: "",
        semesters: [
          { id: "1", semesterName: "Semester 1", sgpa: "" },
          { id: "2", semesterName: "Semester 2", sgpa: "" },
        ],
      },
    ]);

  const handleRemoveDegree = (id: string) => setDegrees((prev) => prev.filter((d) => d.id !== id));
  const handleDegreeChange = (id: string, field: keyof DegreeEntry, value: any) => setDegrees((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)));

  const handleAddSemester = (deg: DegreeEntry) => {
    const semList = deg.semesters || [];
    const nextSemNum = semList.length + 1;
    setDegrees((prev) =>
      prev.map((d) => {
        if (d.id === deg.id) {
          return {
            ...d,
            semesters: [...semList, { id: Date.now().toString(), semesterName: `Semester ${nextSemNum}`, sgpa: "" }],
          };
        }
        return d;
      })
    );
  };

  const handleRemoveSemester = (degreeId: string, semId: string) => {
    setDegrees((prev) =>
      prev.map((d) => {
        if (d.id === degreeId) {
          return { ...d, semesters: (d.semesters || []).filter((s) => s.id !== semId) };
        }
        return d;
      })
    );
  };

  const handleSemesterChange = (degreeId: string, semId: string, field: keyof SemesterSgpaEntry, value: string) => {
    setDegrees((prev) =>
      prev.map((d) => {
        if (d.id === degreeId) {
          return {
            ...d,
            semesters: (d.semesters || []).map((s) => (s.id === semId ? { ...s, [field]: value } : s)),
          };
        }
        return d;
      })
    );
  };

  // Language Handlers
  const handleAddLanguage = () => setSpokenLanguages((prev) => [...prev, { id: Date.now().toString(), languageName: "", fluency: "Fluent" }]);
  const handleRemoveLanguage = (id: string) => setSpokenLanguages((prev) => prev.filter((l) => l.id !== id));
  const handleLanguageChange = (id: string, field: keyof LanguageEntry, value: any) => setSpokenLanguages((prev) => prev.map((l) => (l.id === id ? { ...l, [field]: value } : l)));

  // Services, Exp, Projects Handlers
  const handleAddService = () => setServicesOffered((prev) => [...prev, { id: Date.now().toString(), title: "", description: "", priceRate: "", isOpenToOrders: true }]);
  const handleRemoveService = (id: string) => setServicesOffered((prev) => prev.filter((s) => s.id !== id));
  const handleServiceChange = (id: string, field: keyof ServiceOfferedEntry, value: any) => setServicesOffered((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));

  const handleAddExperience = () => setExperiences((prev) => [...prev, { id: Date.now().toString(), companyName: "", roleTitle: "", duration: "", description: "" }]);
  const handleRemoveExperience = (id: string) => setExperiences((prev) => prev.filter((e) => e.id !== id));
  const handleExperienceChange = (id: string, field: keyof WorkExperienceEntry, value: string) => setExperiences((prev) => prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)));

  const handleAddCustomProject = () => setCustomProjects((prev) => [...prev, { id: Date.now().toString(), title: "", description: "", githubUrl: "", liveDemoUrl: "", technologies: "" }]);
  const handleRemoveCustomProject = (id: string) => setCustomProjects((prev) => prev.filter((p) => p.id !== id));
  const handleCustomProjectChange = (id: string, field: keyof CustomProjectEntry, value: string) => setCustomProjects((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));

  // Instant Auto Save to Firestore on Visibility Toggle
  const saveCurrentStateToFirestore = async (overrides?: Record<string, any>) => {
    if (!activeUid) return;
    setAutoSaveStatus("saving");
    const techSkillsArray = technicalSkills.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
    const otherSkillsArray = otherSkills.split(",").map((s) => s.trim()).filter((s) => s.length > 0);

    try {
      const userRef = doc(db, "users", activeUid);
      await updateDoc(userRef, {
        displayName: displayName.trim(),
        customPhotoURL: customPhotoURL.trim(),
        bio: bio.trim(),
        isPrivate: isPrivate,
        submittedAt: serverTimestamp(),
        socialLinks: {
          github: githubUrl.trim(),
          linkedin: linkedinUrl.trim(),
          twitter: twitterUrl.trim(),
          instagram: instagramUrl.trim(),
          facebook: facebookUrl.trim(),
        },
        portfolioData: {
          customPhotoURL: customPhotoURL.trim(),
          headline: headline.trim(),
          location: location.trim(),
          bio: bio.trim(),
          resumeUrl: resumeUrl.trim(),
          isPrivate: isPrivate,
          availableForWork: availableForWork,
          contactEmail: contactEmail.trim(),
          whatsappNumber: whatsappNumber.trim(),
          githubUrl: githubUrl.trim(),
          linkedinUrl: linkedinUrl.trim(),
          twitterUrl: twitterUrl.trim(),
          instagramUrl: instagramUrl.trim(),
          facebookUrl: facebookUrl.trim(),

          mainSectionOrder: mainSections.map((s) => s.id),

          isHighSchoolVisible,
          isPreUniversityVisible,
          isBioVisible,
          isHeadlineVisible,
          isLocationVisible,
          isResumeVisible,
          isContactVisible,

          primarySchools,
          highSchoolName: highSchoolName.trim(),
          highSchoolYear: highSchoolYear.trim(),
          grade10Marks: grade10Marks.trim(),
          highSchoolCity: highSchoolCity.trim(),
          highSchoolCountry: highSchoolCountry.trim(),
          grade10Subjects,

          preUniversityName: preUniversityName.trim(),
          preUniversityYear: preUniversityYear.trim(),
          grade12Marks: grade12Marks.trim(),
          preUniversityCity: preUniversityCity.trim(),
          preUniversityCountry: preUniversityCountry.trim(),
          grade12Subjects,

          degrees,
          servicesOffered,
          technicalSkills: techSkillsArray,
          otherSkills: otherSkillsArray,
          hobbies: hobbies.trim(),
          spokenLanguages,

          experiences,
          customProjects,

          learningCertifications,
          achievementCertifications,
          professionalCertifications,
          certifications: learningCertifications,
          ...overrides,
        },
      });
      setAutoSaveStatus("saved");
    } catch (err) {
      console.error("Error saving visibility toggle instantly:", err);
      setAutoSaveStatus("saved");
    }
  };

  // Creator Toggle Live vs Pause Status Handler
  const handleToggleCreatorPauseLive = async () => {
    if (!activeUid) return;

    // If portfolio was paused by Admin from Admin Control Panel, creator CANNOT directly unpause!
    if (portfolioStatus === "paused") {
      setShowAdminPauseRequestModal(true);
      return;
    }

    const newStatus = portfolioStatus === "approved" ? "paused_by_creator" : "approved";
    setPortfolioStatus(newStatus);
    try {
      const userRef = doc(db, "users", activeUid);
      await updateDoc(userRef, {
        portfolioStatus: newStatus,
        "portfolioData.portfolioStatus": newStatus,
        requestedUnpause: false,
      });
      if (newStatus === "paused_by_creator") {
        toast.success("Portfolio paused by creator");
      } else {
        toast.success("Portfolio is now LIVE & Published!");
      }
    } catch (err) {
      console.error("Error toggling creator pause/live status:", err);
      toast.error("Failed to update portfolio live status.");
    }
  };

  // Instant Account Privacy (Public vs Private) Handler
  const handleToggleAccountPrivacy = async () => {
    const nextPrivate = !isPrivate;
    setIsPrivate(nextPrivate);
    await saveCurrentStateToFirestore({ isPrivate: nextPrivate });
    if (nextPrivate) {
      toast("🔒 Your account is now PRIVATE! Detailed sections are locked from public viewers.", {
        icon: "🔒",
        duration: 3500,
        style: { borderRadius: "16px", background: "#f59e0b", color: "#ffffff", fontWeight: "bold", fontSize: "12px" },
      });
    } else {
      toast("🌐 Your account is now PUBLIC! Public viewers can explore your full portfolio.", {
        icon: "🌐",
        duration: 3500,
        style: { borderRadius: "16px", background: "#059669", color: "#ffffff", fontWeight: "bold", fontSize: "12px" },
      });
    }
  };

  // Entry Visibility Toggle Handlers with Instant Firestore Auto-Save
  const togglePrimarySchoolVisibility = (id: string) => {
    const updated = primarySchools.map((s) => (s.id === id ? { ...s, isVisible: s.isVisible === false ? true : false } : s));
    setPrimarySchools(updated);
    saveCurrentStateToFirestore({ primarySchools: updated });
  };
  const toggleDegreeVisibility = (id: string) => {
    const updated = degrees.map((d) => (d.id === id ? { ...d, isVisible: d.isVisible === false ? true : false } : d));
    setDegrees(updated);
    saveCurrentStateToFirestore({ degrees: updated });
  };
  const toggleServiceVisibility = (id: string) => {
    const updated = servicesOffered.map((s) => (s.id === id ? { ...s, isVisible: s.isVisible === false ? true : false } : s));
    setServicesOffered(updated);
    saveCurrentStateToFirestore({ servicesOffered: updated });
  };
  const toggleExperienceVisibility = (id: string) => {
    const updated = experiences.map((e) => (e.id === id ? { ...e, isVisible: e.isVisible === false ? true : false } : e));
    setExperiences(updated);
    saveCurrentStateToFirestore({ experiences: updated });
  };
  const toggleCustomProjectVisibility = (id: string) => {
    const updated = customProjects.map((p) => (p.id === id ? { ...p, isVisible: p.isVisible === false ? true : false } : p));
    setCustomProjects(updated);
    saveCurrentStateToFirestore({ customProjects: updated });
  };
  const toggleLearningCertVisibility = (id: string) => {
    const updated = learningCertifications.map((c) => (c.id === id ? { ...c, isVisible: c.isVisible === false ? true : false } : c));
    setLearningCertifications(updated);
    saveCurrentStateToFirestore({ learningCertifications: updated });
  };
  const toggleAchievementCertVisibility = (id: string) => {
    const updated = achievementCertifications.map((c) => (c.id === id ? { ...c, isVisible: c.isVisible === false ? true : false } : c));
    setAchievementCertifications(updated);
    saveCurrentStateToFirestore({ achievementCertifications: updated });
  };
  const toggleProfessionalCertVisibility = (id: string) => {
    const updated = professionalCertifications.map((c) => (c.id === id ? { ...c, isVisible: c.isVisible === false ? true : false } : c));
    setProfessionalCertifications(updated);
    saveCurrentStateToFirestore({ professionalCertifications: updated });
  };
  const toggleLanguageVisibility = (id: string) => {
    const updated = spokenLanguages.map((l) => (l.id === id ? { ...l, isVisible: l.isVisible === false ? true : false } : l));
    setSpokenLanguages(updated);
    saveCurrentStateToFirestore({ spokenLanguages: updated });
  };

  const toggleHighSchoolSectionVisibility = () => {
    const nextVal = !isHighSchoolVisible;
    setIsHighSchoolVisible(nextVal);
    saveCurrentStateToFirestore({ isHighSchoolVisible: nextVal });
  };
  const togglePreUniversitySectionVisibility = () => {
    const nextVal = !isPreUniversityVisible;
    setIsPreUniversityVisible(nextVal);
    saveCurrentStateToFirestore({ isPreUniversityVisible: nextVal });
  };
  const toggleBioFieldVisibility = () => {
    const nextVal = !isBioVisible;
    setIsBioVisible(nextVal);
    saveCurrentStateToFirestore({ isBioVisible: nextVal });
  };
  const toggleHeadlineFieldVisibility = () => {
    const nextVal = !isHeadlineVisible;
    setIsHeadlineVisible(nextVal);
    saveCurrentStateToFirestore({ isHeadlineVisible: nextVal });
  };
  const toggleLocationFieldVisibility = () => {
    const nextVal = !isLocationVisible;
    setIsLocationVisible(nextVal);
    saveCurrentStateToFirestore({ isLocationVisible: nextVal });
  };
  const toggleResumeFieldVisibility = () => {
    const nextVal = !isResumeVisible;
    setIsResumeVisible(nextVal);
    saveCurrentStateToFirestore({ isResumeVisible: nextVal });
  };
  const toggleContactFieldVisibility = () => {
    const nextVal = !isContactVisible;
    setIsContactVisible(nextVal);
    saveCurrentStateToFirestore({ isContactVisible: nextVal });
  };

  const renderVisibilityToggle = (isVisible: boolean | undefined, onToggle: () => void) => {
    const visible = isVisible !== false;
    const handleToggleClick = () => {
      onToggle();
      if (visible) {
        toast("🙈 Item is now HIDDEN from all public viewers & live profile!", {
          icon: "🙈",
          duration: 3500,
          style: {
            borderRadius: "16px",
            background: "#18181b",
            color: "#f4f4f5",
            fontWeight: "bold",
            fontSize: "12px",
            border: "1px solid #3f3f46",
          },
        });
      } else {
        toast("👁️ Item is now VISIBLE on live public profile!", {
          icon: "👁️",
          duration: 3500,
          style: {
            borderRadius: "16px",
            background: "#059669",
            color: "#ffffff",
            fontWeight: "bold",
            fontSize: "12px",
          },
        });
      }
    };

    return (
      <button
        type="button"
        onClick={handleToggleClick}
        className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer select-none shrink-0 shadow-2xs ${
          visible
            ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-200 dark:hover:bg-emerald-900"
            : "bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-300 dark:border-zinc-700 opacity-80 hover:opacity-100"
        }`}
        title={visible ? "Visible to Viewers on Public Profile" : "Hidden from Public Profile"}
      >
        {visible ? <Eye className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
        <span>{visible ? "Visible to Viewers" : "Hidden"}</span>
      </button>
    );
  };

  // Certificate Handlers for 3 distinct sections
  const handleAddLearningCert = () => setLearningCertifications((prev) => [...prev, { id: Date.now().toString(), title: "", issuer: "", credentialUrl: "", certificateImageUrl: "" }]);
  const handleRemoveLearningCert = (id: string) => setLearningCertifications((prev) => prev.filter((c) => c.id !== id));
  const handleLearningCertChange = (id: string, field: keyof CertificationEntry, value: string) => setLearningCertifications((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));

  const handleAddAchievementCert = () => setAchievementCertifications((prev) => [...prev, { id: Date.now().toString(), title: "", issuer: "", credentialUrl: "", certificateImageUrl: "" }]);
  const handleRemoveAchievementCert = (id: string) => setAchievementCertifications((prev) => prev.filter((c) => c.id !== id));
  const handleAchievementCertChange = (id: string, field: keyof CertificationEntry, value: string) => setAchievementCertifications((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));

  const handleAddProfessionalCert = () => setProfessionalCertifications((prev) => [...prev, { id: Date.now().toString(), title: "", issuer: "", credentialUrl: "", certificateImageUrl: "" }]);
  const handleRemoveProfessionalCert = (id: string) => setProfessionalCertifications((prev) => prev.filter((c) => c.id !== id));
  const handleProfessionalCertChange = (id: string, field: keyof CertificationEntry, value: string) => setProfessionalCertifications((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));

  // Save Draft Silently Handler (Without Submitting for Admin Approval)
  const handleSaveDraftSilently = async () => {
    if (!activeUid) return;
    setSaving(true);
    const techSkillsArray = technicalSkills.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
    const otherSkillsArray = otherSkills.split(",").map((s) => s.trim()).filter((s) => s.length > 0);

    try {
      const userRef = doc(db, "users", activeUid);
      await updateDoc(userRef, {
        displayName: displayName.trim(),
        customPhotoURL: customPhotoURL.trim(),
        bio: bio.trim(),
        isPrivate: isPrivate,
        submittedAt: serverTimestamp(),
        socialLinks: {
          github: githubUrl.trim(),
          linkedin: linkedinUrl.trim(),
          twitter: twitterUrl.trim(),
          instagram: instagramUrl.trim(),
          facebook: facebookUrl.trim(),
        },
        portfolioData: {
          customPhotoURL: customPhotoURL.trim(),
          headline: headline.trim(),
          location: location.trim(),
          bio: bio.trim(),
          resumeUrl: resumeUrl.trim(),
          isPrivate: isPrivate,
          availableForWork: availableForWork,
          contactEmail: contactEmail.trim(),
          whatsappNumber: whatsappNumber.trim(),
          githubUrl: githubUrl.trim(),
          linkedinUrl: linkedinUrl.trim(),
          twitterUrl: twitterUrl.trim(),
          instagramUrl: instagramUrl.trim(),
          facebookUrl: facebookUrl.trim(),

          mainSectionOrder: mainSections.map((s) => s.id),

          isHighSchoolVisible,
          isPreUniversityVisible,
          isBioVisible,
          isHeadlineVisible,
          isLocationVisible,
          isResumeVisible,
          isContactVisible,

          primarySchools,
          highSchoolName: highSchoolName.trim(),
          highSchoolYear: highSchoolYear.trim(),
          grade10Marks: grade10Marks.trim(),
          highSchoolCity: highSchoolCity.trim(),
          highSchoolCountry: highSchoolCountry.trim(),
          grade10Subjects,

          preUniversityName: preUniversityName.trim(),
          preUniversityYear: preUniversityYear.trim(),
          grade12Marks: grade12Marks.trim(),
          preUniversityCity: preUniversityCity.trim(),
          preUniversityCountry: preUniversityCountry.trim(),
          grade12Subjects,

          degrees,
          servicesOffered,
          technicalSkills: techSkillsArray,
          otherSkills: otherSkillsArray,
          hobbies: hobbies.trim(),
          spokenLanguages,

          experiences,
          customProjects,

          learningCertifications,
          achievementCertifications,
          professionalCertifications,
          certifications: learningCertifications,
        },
      });

      toast.success("Draft saved silently 💾");
      if (onSaved) onSaved();
    } catch (err) {
      console.error("Error saving draft:", err);
      toast.error("Failed to save draft.");
    } finally {
      setSaving(false);
    }
  };

  // Submit Handler
  const handleSubmitForApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUid || !isDeclared) return;

    setSaving(true);
    const techSkillsArray = technicalSkills.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
    const otherSkillsArray = otherSkills.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
    const nextStatus = portfolioStatus === "approved" ? "approved" : "pending";

    try {
      const userRef = doc(db, "users", activeUid);
      await updateDoc(userRef, {
        displayName: displayName.trim(),
        customPhotoURL: customPhotoURL.trim(),
        bio: bio.trim(),
        isPrivate: isPrivate,
        portfolioStatus: nextStatus,
        submittedAt: serverTimestamp(),
        socialLinks: {
          github: githubUrl.trim(),
          linkedin: linkedinUrl.trim(),
          twitter: twitterUrl.trim(),
          instagram: instagramUrl.trim(),
          facebook: facebookUrl.trim(),
        },
        portfolioData: {
          customPhotoURL: customPhotoURL.trim(),
          headline: headline.trim(),
          location: location.trim(),
          bio: bio.trim(),
          resumeUrl: resumeUrl.trim(),
          isPrivate: isPrivate,
          availableForWork: availableForWork,
          contactEmail: contactEmail.trim(),
          whatsappNumber: whatsappNumber.trim(),
          githubUrl: githubUrl.trim(),
          linkedinUrl: linkedinUrl.trim(),
          twitterUrl: twitterUrl.trim(),
          instagramUrl: instagramUrl.trim(),
          facebookUrl: facebookUrl.trim(),

          mainSectionOrder: mainSections.map((s) => s.id),

          primarySchools,
          highSchoolName: highSchoolName.trim(),
          highSchoolYear: highSchoolYear.trim(),
          grade10Marks: grade10Marks.trim(),
          highSchoolCity: highSchoolCity.trim(),
          highSchoolCountry: highSchoolCountry.trim(),
          grade10Subjects,

          preUniversityName: preUniversityName.trim(),
          preUniversityYear: preUniversityYear.trim(),
          grade12Marks: grade12Marks.trim(),
          preUniversityCity: preUniversityCity.trim(),
          preUniversityCountry: preUniversityCountry.trim(),
          grade12Subjects,

          degrees,
          servicesOffered,
          technicalSkills: techSkillsArray,
          otherSkills: otherSkillsArray,
          hobbies: hobbies.trim(),
          spokenLanguages,

          experiences,
          customProjects,

          learningCertifications,
          achievementCertifications,
          professionalCertifications,
          certifications: learningCertifications,
        },
      });

      setPortfolioStatus(nextStatus);
      toast.success("Portfolio saved successfully!");
      if (nextStatus === "pending") setShowSubmitModal(true);
      if (onSaved) onSaved();
    } catch (err) {
      console.error("Error submitting portfolio:", err);
      toast.error("Failed to save portfolio.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12 font-sans font-bold">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmitForApproval} className="bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xs space-y-6 font-sans font-bold overflow-hidden">
      {/* Submission Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 sm:p-8 text-center space-y-5 shadow-2xl relative">
            <div className="p-3 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 w-max mx-auto border border-emerald-300 dark:border-emerald-800">
              <UploadCloud className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                Portfolio Submitted for Approval
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed font-semibold">
                Your portfolio has been submitted to the Admin for review. Once approved, it will be published live on Profolio!
              </p>
            </div>

            <Button
              type="button"
              onClick={() => setShowSubmitModal(false)}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-xl shadow-md"
            >
              Got it, Thank You!
            </Button>
          </div>
        </div>
      )}

      {/* Account Privacy Confirmation Modal */}
      {showPrivacyConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="p-3.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {isPrivate ? "Make Account Public? 🌐" : "Make Account Private? 🔒"}
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {isPrivate
                  ? "Making your account Public will allow recruiters and visitors to view your full academic timeline, work experiences, and project repositories."
                  : "Making your account Private will lock your academic timeline, work experiences, and project repositories from public viewers. Only basic profile info will be shown."}
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPrivacyConfirmModal(false)}
                className="text-xs font-extrabold px-5 py-2.5 rounded-xl border-zinc-300"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  setShowPrivacyConfirmModal(false);
                  await handleToggleAccountPrivacy();
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-md"
              >
                {isPrivate ? "Confirm & Make Public 🌐" : "Confirm & Set Private 🔒"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Pause / Make Live Confirmation Modal */}
      {showPauseLiveConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="p-3.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 w-max mx-auto border border-orange-300">
              <Clock className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {portfolioStatus === "approved" ? "Pause Your Live Portfolio? ⏸️" : "Make Portfolio Live Again? 🟢"}
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {portfolioStatus === "approved"
                  ? "Pausing your portfolio will temporarily hide it from public viewers and display a 'Portfolio Paused by Creator' notice. You can unpause it anytime."
                  : "Making your portfolio live will restore public visibility across the Profolio directory and custom route."}
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPauseLiveConfirmModal(false)}
                className="text-xs font-extrabold px-5 py-2.5 rounded-xl border-zinc-300"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  setShowPauseLiveConfirmModal(false);
                  await handleToggleCreatorPauseLive();
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-md"
              >
                {portfolioStatus === "approved" ? "Confirm & Pause" : "Confirm & Make Live"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Request Admin to Unpause Modal */}
      {showAdminPauseRequestModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-900/60 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="p-3.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 w-max mx-auto border border-amber-300">
              <Clock className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                Request Admin to Make Live
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Your portfolio was paused by the Administrator. Write a message below explaining your updates to the Admin to request making your portfolio live again.
              </p>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="text-xs font-extrabold text-zinc-700 dark:text-zinc-300">
                Message for Master Admin:
              </label>
              <textarea
                rows={3}
                value={unpauseMessageText}
                onChange={(e) => setUnpauseMessageText(e.target.value)}
                placeholder="e.g. Hi Admin, I have updated my certificates and project links. Please review and make my portfolio live again!"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold text-zinc-900 dark:text-zinc-100 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAdminPauseRequestModal(false)}
                className="text-xs font-extrabold px-5 py-2.5 rounded-xl border-zinc-300"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSendUnpauseRequest}
                disabled={sendingUnpauseRequest}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-md"
              >
                {sendingUnpauseRequest ? "Sending Request..." : "Send Request to Admin"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Deletion Confirmation Modal for All Portfolio Entries */}
      {deleteConfirmTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-red-300 dark:border-red-900/60 rounded-3xl max-w-md w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="p-3.5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 w-max mx-auto border border-red-300">
              <Trash2 className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                Confirm Deletion
              </h3>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Are you sure you want to delete this {deleteConfirmTarget.name ? `"${deleteConfirmTarget.name}"` : "item"} entry? This action will remove it from your draft.
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteConfirmTarget(null)}
                className="text-xs font-extrabold px-5 py-2.5 rounded-xl border-zinc-300"
              >
                Cancel Deletion
              </Button>
              <Button
                type="button"
                onClick={handleExecuteConfirmedDeletion}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-md"
              >
                Confirm Deletion
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Header & Badges */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 shrink-0">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {builderCms.builderHeaderTitle || "Interactive Portfolio and CV Builder"}
            </h2>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Build your verified academic timeline, work experiences, projects, and credentials.
            </p>
          </div>
        </div>

        {/* Live Status & Creator Controls Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Creator Live vs Pause Control for Approved / Paused Portfolios */}
          {(portfolioStatus === "approved" || portfolioStatus === "paused_by_creator" || portfolioStatus === "paused") && (
            <Button
              type="button"
              onClick={() => {
                if (portfolioStatus === "paused") {
                  setShowAdminPauseRequestModal(true);
                } else {
                  setShowPauseLiveConfirmModal(true);
                }
              }}
              variant="outline"
              className={`text-xs font-extrabold px-3 py-1 rounded-full border flex items-center gap-1.5 transition-all cursor-pointer ${
                portfolioStatus === "approved"
                  ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-orange-100 hover:text-orange-700 hover:border-orange-300"
                  : portfolioStatus === "paused"
                  ? "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 border-red-300 dark:border-red-800 hover:bg-emerald-100 hover:text-emerald-700"
                  : "bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-800 hover:bg-emerald-100 hover:text-emerald-700 hover:border-emerald-300"
              }`}
            >
              {portfolioStatus === "approved" ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Approved & Live (Click to Pause)</span>
                </>
              ) : portfolioStatus === "paused_by_creator" ? (
                <>
                  <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  <span>Paused by Creator (Click to Make Live)</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span>Paused by Admin (Request Live)</span>
                </>
              )}
            </Button>
          )}

          {portfolioStatus === "pending" && (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
              <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Pending Review</span>
            </span>
          )}
        </div>
      </div>

      {/* SECTION REARRANGER WIDGET */}
      <div className="p-4 rounded-3xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 space-y-3">
        <div className="flex items-center justify-between cursor-pointer select-none" onClick={() => toggleSectionCollapse("secRearrange")}>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
              Rearrange Main Portfolio Sections Display Order
            </span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("secRearrange"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
            {(collapsedSections["secRearrange"] ?? true) ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
            <span>{(collapsedSections["secRearrange"] ?? true) ? "Expand +" : "Minimize -"}</span>
          </Button>
        </div>

        {!(collapsedSections["secRearrange"] ?? true) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {mainSections.map((sec, idx) => (
              <div key={sec.id} className="p-2.5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 shadow-2xs">
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">
                  {idx + 1}. {sec.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(mainSections, setMainSections, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={idx === mainSections.length - 1} onClick={() => moveItemDown(mainSections, setMainSections, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 1: Basic Profile & Social Links */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec1")}>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>1. Basic Profile & Social Links</span>
          </h3>
          <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec1"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
            {collapsedSections["sec1"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
            <span>{collapsedSections["sec1"] ? "Expand +" : "Minimize -"}</span>
          </Button>
        </div>

        {!collapsedSections["sec1"] && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Full Display Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Abdullah Saami"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Professional Headline</label>
                  {renderVisibilityToggle(isHeadlineVisible, toggleHeadlineFieldVisibility)}
                </div>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Full-Stack Engineer & Creator"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Custom Profile Photo URL</label>
                <input
                  type="url"
                  value={customPhotoURL}
                  onChange={(e) => handlePhotoUrlInputChange(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... or https://i.postimg.cc/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold"
                />
                <GoogleDriveHelpLink />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Live CV / Resume URL (Google Drive PDF Share Link / Direct PDF / Image)</span>
                  </label>
                  {renderVisibilityToggle(isResumeVisible, toggleResumeFieldVisibility)}
                </div>
                <input
                  type="url"
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/FILE_ID/view?usp=sharing"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold"
                />
                <GoogleDriveHelpLink />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Location (City & Country)</label>
                  {renderVisibilityToggle(isLocationVisible, toggleLocationFieldVisibility)}
                </div>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Bangalore, India"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
                <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Professional Bio & Executive Summary</label>
                {renderVisibilityToggle(isBioVisible, toggleBioFieldVisibility)}
              </div>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write a compelling overview of your engineering journey..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold resize-none"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">Contact Email & Social Links</span>
                {renderVisibilityToggle(isContactVisible, toggleContactFieldVisibility)}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input type="email" placeholder="Contact Email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                <input type="text" placeholder="WhatsApp Number" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                <input type="url" placeholder="GitHub URL" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                <input type="url" placeholder="LinkedIn URL" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                <input type="url" placeholder="X (Twitter) URL" value={twitterUrl} onChange={(e) => setTwitterUrl(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                <input type="url" placeholder="Instagram URL" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: Academic Qualifications Timeline */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec2")}>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>2. Academic Qualifications & Rearrangeable Timeline</span>
          </h3>
          <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec2"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
            {collapsedSections["sec2"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
            <span>{collapsedSections["sec2"] ? "Expand +" : "Minimize -"}</span>
          </Button>
        </div>

        {!collapsedSections["sec2"] && (
          <div className="space-y-6 pt-2">

        {/* Primary & Middle Schools */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <label className="block text-xs font-extrabold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <School className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Primary & Middle Schools</span>
            </label>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddPrimarySchool}
              className="w-full sm:w-auto text-xs border-emerald-300 text-emerald-600 rounded-xl px-3 py-1.5 font-bold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Primary / Middle School</span>
            </Button>
          </div>

          {primarySchools.map((ps, idx) => (
            <div key={ps.id || idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">School Entry #{idx + 1}</span>
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    {ps.category || categorizeSchoolGrade(ps.gradeRange)}
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                  {renderVisibilityToggle(ps.isVisible, () => togglePrimarySchoolVisibility(ps.id))}
                  <div className="flex items-center gap-1 shrink-0">
                    <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(primarySchools, setPrimarySchools, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                      <ArrowUp className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" disabled={idx === primarySchools.length - 1} onClick={() => moveItemDown(primarySchools, setPrimarySchools, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                      <ArrowDown className="w-4 h-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "primarySchool", id: ps.id, name: ps.schoolName || "Primary School Entry" })} className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 h-auto rounded-lg shrink-0" title="Delete Entry">
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input type="text" placeholder="School Name" value={ps.schoolName} onChange={(e) => handlePrimarySchoolChange(ps.id, "schoolName", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                <input type="text" placeholder="Grade Range (1st to 5th or 6th to 9th)" value={ps.gradeRange || ""} onChange={(e) => handlePrimarySchoolChange(ps.id, "gradeRange", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                <input type="text" placeholder="Years (2014 - 2019)" value={ps.yearsAttended || ""} onChange={(e) => handlePrimarySchoolChange(ps.id, "yearsAttended", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                <div className="grid grid-cols-2 gap-1.5">
                  <input type="text" placeholder="Bangalore" value={ps.city || "Bangalore"} onChange={(e) => handlePrimarySchoolChange(ps.id, "city", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                  <input type="text" placeholder="India" value={ps.country || "India"} onChange={(e) => handlePrimarySchoolChange(ps.id, "country", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 10th High School */}
        <div className="p-4 sm:p-5 rounded-3xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
            <label className="block text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 shrink-0">
              <School className="w-4 h-4 text-emerald-500" />
              <span>High School (10th Grade) Marks Calculator</span>
            </label>

            <div className="flex items-center gap-2 flex-wrap">
              {renderVisibilityToggle(isHighSchoolVisible, toggleHighSchoolSectionVisibility)}
              <Button
                type="button"
                onClick={handleCalculate10thMarks}
                variant="outline"
                size="sm"
                className="w-full sm:w-auto text-xs border-emerald-500 text-emerald-600 dark:text-emerald-400 font-extrabold rounded-xl px-3 py-1 flex items-center justify-center gap-1"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Calculate Total Marks & Percentage</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" value={highSchoolName} onChange={(e) => setHighSchoolName(e.target.value)} placeholder="High School Name" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
            <input type="text" value={highSchoolYear} onChange={(e) => setHighSchoolYear(e.target.value)} placeholder="Completion Year (e.g. 2020)" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
            <input type="text" value={grade10Marks} onChange={(e) => setGrade10Marks(e.target.value)} placeholder="Overall Marks (Auto-calculated or Manual)" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-extrabold text-emerald-600" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input type="text" value={highSchoolCity} onChange={(e) => setHighSchoolCity(e.target.value)} placeholder="Bangalore" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
            <input type="text" value={highSchoolCountry} onChange={(e) => setHighSchoolCountry(e.target.value)} placeholder="India" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">10th Subjects Breakdown</span>
              <Button type="button" variant="outline" size="sm" onClick={handleAdd10thSubject} className="text-xs border-emerald-300 text-emerald-600 rounded-xl px-2.5 py-1 font-bold flex items-center gap-1">
                <Plus className="w-3 h-3" />
                <span>Add Subject</span>
              </Button>
            </div>

            {grade10Subjects.map((sub) => (
              <div key={sub.id} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 w-full max-w-full overflow-hidden">
                <input type="text" placeholder="Subject Name" value={sub.subjectName} onChange={(e) => handle10thSubjectChange(sub.id, "subjectName", e.target.value)} className="flex-1 w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                <div className="flex items-center gap-2 shrink-0 justify-between sm:justify-end w-full sm:w-auto">
                  <input type="text" placeholder="Max (100)" value={sub.maxMarks} onChange={(e) => handle10thSubjectChange(sub.id, "maxMarks", e.target.value)} className="w-1/3 sm:w-20 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                  <input type="text" placeholder="Obtained" value={sub.marksObtained} onChange={(e) => handle10thSubjectChange(sub.id, "marksObtained", e.target.value)} className="w-1/3 sm:w-24 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold text-emerald-600 font-bold" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "10thSubject", id: sub.id, name: sub.subjectName || "10th Subject" })} className="text-red-500 p-2 h-auto shrink-0 border border-red-200 dark:border-red-900/50 rounded-xl bg-red-50 dark:bg-red-950/30">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 12th Pre-University */}
        <div className="p-4 sm:p-5 rounded-3xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
            <label className="block text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 shrink-0">
              <School className="w-4 h-4 text-emerald-500" />
              <span>Pre-University (12th Grade) Marks Calculator</span>
            </label>

            <div className="flex items-center gap-2 flex-wrap">
              {renderVisibilityToggle(isPreUniversityVisible, togglePreUniversitySectionVisibility)}
              <Button
                type="button"
                onClick={handleCalculate12thMarks}
                variant="outline"
                size="sm"
                className="w-full sm:w-auto text-xs border-emerald-500 text-emerald-600 dark:text-emerald-400 font-extrabold rounded-xl px-3 py-1 flex items-center justify-center gap-1"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Calculate Total Marks & Percentage</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" value={preUniversityName} onChange={(e) => setPreUniversityName(e.target.value)} placeholder="Pre-University College Name" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
            <input type="text" value={preUniversityYear} onChange={(e) => setPreUniversityYear(e.target.value)} placeholder="Completion Year (e.g. 2022)" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
            <input type="text" value={grade12Marks} onChange={(e) => setGrade12Marks(e.target.value)} placeholder="Overall Marks (Auto-calculated or Manual)" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-extrabold text-emerald-600" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input type="text" value={preUniversityCity} onChange={(e) => setPreUniversityCity(e.target.value)} placeholder="Bangalore" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
            <input type="text" value={preUniversityCountry} onChange={(e) => setPreUniversityCountry(e.target.value)} placeholder="India" className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">12th Subjects Breakdown</span>
              <Button type="button" variant="outline" size="sm" onClick={handleAdd12thSubject} className="text-xs border-emerald-300 text-emerald-600 rounded-xl px-2.5 py-1 font-bold flex items-center gap-1">
                <Plus className="w-3 h-3" />
                <span>Add Subject</span>
              </Button>
            </div>

            {grade12Subjects.map((sub) => (
              <div key={sub.id} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 w-full max-w-full overflow-hidden">
                <input type="text" placeholder="Subject Name" value={sub.subjectName} onChange={(e) => handle12thSubjectChange(sub.id, "subjectName", e.target.value)} className="flex-1 w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                <div className="flex items-center gap-2 shrink-0 justify-between sm:justify-end w-full sm:w-auto">
                  <input type="text" placeholder="Max (100)" value={sub.maxMarks} onChange={(e) => handle12thSubjectChange(sub.id, "maxMarks", e.target.value)} className="w-1/3 sm:w-20 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                  <input type="text" placeholder="Obtained" value={sub.marksObtained} onChange={(e) => handle12thSubjectChange(sub.id, "marksObtained", e.target.value)} className="w-1/3 sm:w-24 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold text-emerald-600 font-bold" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "12thSubject", id: sub.id, name: sub.subjectName || "12th Subject" })} className="text-red-500 p-2 h-auto shrink-0 border border-red-200 dark:border-red-900/50 rounded-xl bg-red-50 dark:bg-red-950/30">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Degrees */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Degrees & University Diplomas</span>
            </label>
            <Button type="button" variant="outline" size="sm" onClick={handleAddDegree} className="w-full sm:w-auto text-xs border-emerald-300 text-emerald-600 rounded-xl px-3 py-1.5 font-bold flex items-center justify-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Degree</span>
            </Button>
          </div>

          {degrees.map((deg, idx) => {
            const maxSemesters = getMaxAllowedSemesters(deg.status, deg.currentYear, deg.courseDuration);
            const isFinalYearOrGraduated =
              deg.status === "Graduated / Completed" ||
              (deg.currentYear && parseInt(deg.currentYear[0], 10) >= (parseInt(deg.courseDuration || "4", 10) || 4));

            return (
              <div key={deg.id || idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-2.5">
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Degree #{idx + 1}</span>

                  <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                    {renderVisibilityToggle(deg.isVisible, () => toggleDegreeVisibility(deg.id))}
                    <div className="flex items-center gap-1 shrink-0">
                      <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(degrees, setDegrees, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" disabled={idx === degrees.length - 1} onClick={() => moveItemDown(degrees, setDegrees, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "degree", id: deg.id, name: deg.degreeName || "Degree Entry" })} className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 h-auto rounded-lg shrink-0" title="Delete Entry">
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" placeholder="Degree (e.g. B.Tech Computer Science)" value={deg.degreeName} onChange={(e) => handleDegreeChange(deg.id, "degreeName", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                  <input type="text" placeholder="Institution Name" value={deg.institutionName || ""} onChange={(e) => handleDegreeChange(deg.id, "institutionName", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />

                  <select value={deg.status} onChange={(e) => handleDegreeChange(deg.id, "status", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold">
                    <option value="Enrolled Student">Enrolled Student</option>
                    <option value="Graduated / Completed">Graduated / Completed</option>
                  </select>

                  <select value={deg.courseDuration || "4 Years"} onChange={(e) => handleDegreeChange(deg.id, "courseDuration", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold">
                    <option value="1 Year">Duration: 1 Year (2 Sems)</option>
                    <option value="2 Years">Duration: 2 Years (4 Sems)</option>
                    <option value="3 Years">Duration: 3 Years (6 Sems)</option>
                    <option value="4 Years">Duration: 4 Years (8 Sems)</option>
                    <option value="5 Years">Duration: 5 Years (10 Sems)</option>
                    <option value="6 Years">Duration: 6 Years (12 Sems)</option>
                  </select>

                  {deg.status === "Enrolled Student" && (
                    <select value={deg.currentYear || "1st Year"} onChange={(e) => handleDegreeChange(deg.id, "currentYear", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-emerald-600">
                      <option value="1st Year">Currently in 1st Year</option>
                      <option value="2nd Year">Currently in 2nd Year</option>
                      <option value="3rd Year">Currently in 3rd Year</option>
                      <option value="4th Year">Currently in 4th Year</option>
                      <option value="5th Year">Currently in 5th Year</option>
                      <option value="6th Year">Currently in 6th Year</option>
                    </select>
                  )}

                  <input type="text" placeholder="Completion Year (e.g. 2024)" value={deg.completionYear || ""} onChange={(e) => handleDegreeChange(deg.id, "completionYear", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />

                  {isFinalYearOrGraduated && (
                    <input type="text" placeholder="Overall Degree CGPA (e.g. 8.9)" value={deg.overallCgpa || ""} onChange={(e) => handleDegreeChange(deg.id, "overallCgpa", e.target.value)} className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-extrabold text-amber-600" />
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Unlocked Semesters ({deg.semesters?.length || 0} / {maxSemesters} Max)
                    </span>
                    {(deg.semesters?.length || 0) < maxSemesters && (
                      <Button type="button" variant="outline" size="sm" onClick={() => handleAddSemester(deg)} className="text-xs border-emerald-300 text-emerald-600 rounded-xl px-2.5 py-1 font-bold flex items-center gap-1">
                        <Plus className="w-3 h-3" />
                        <span>Unlock Next Semester</span>
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {(deg.semesters || []).map((sem) => (
                      <div key={sem.id} className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2">
                        <input type="text" value={sem.semesterName} onChange={(e) => handleSemesterChange(deg.id, sem.id, "semesterName", e.target.value)} className="w-24 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                        <input type="text" placeholder="SGPA (e.g. 8.5)" value={sem.sgpa} onChange={(e) => handleSemesterChange(deg.id, sem.id, "sgpa", e.target.value)} className="flex-1 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-extrabold text-emerald-600" />
                        <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "semester", id: sem.id, degreeId: deg.id, name: sem.semesterName || "Semester SGPA" })} className="text-red-500 p-1 h-auto shrink-0">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
          </div>
          </div>
        )}
      </div>

        {/* SECTION 3: Technical Skills, Hobbies & Languages */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec3")}>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>3. Technical Skills, Hobbies & Languages</span>
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec3"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
              {collapsedSections["sec3"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              <span>{collapsedSections["sec3"] ? "Expand +" : "Minimize -"}</span>
            </Button>
          </div>

          {!collapsedSections["sec3"] && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Technical Skills & Frameworks (Comma Separated)</label>
                  <input type="text" value={technicalSkills} onChange={(e) => setTechnicalSkills(e.target.value)} placeholder="React, Next.js, Node.js, Python, TypeScript, TailwindCSS" className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Other Soft Skills & Design Capabilities (Comma Separated)</label>
                  <input type="text" value={otherSkills} onChange={(e) => setOtherSkills(e.target.value)} placeholder="UI/UX Design, Agile Leadership, System Architecture, Team Mentorship" className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Hobbies & Personal Passions (Comma Separated)</label>
                <input type="text" value={hobbies} onChange={(e) => setHobbies(e.target.value)} placeholder="Open Source Contributing, Competitive Chess, Photography, Mechanical Keyboards" className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs font-semibold" />
              </div>

              {/* Languages Spoken */}
              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Spoken Languages & Fluency</label>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddLanguage} className="text-xs border-emerald-300 text-emerald-600 rounded-xl px-2.5 py-1 font-bold flex items-center gap-1">
                    <Plus className="w-3 h-3" />
                    <span>Add Language</span>
                  </Button>
                </div>

                {spokenLanguages.map((lang) => (
                  <div key={lang.id} className="flex items-center gap-2">
                    {renderVisibilityToggle(lang.isVisible, () => toggleLanguageVisibility(lang.id))}
                    <input type="text" placeholder="Language (e.g. English, Kannada)" value={lang.languageName} onChange={(e) => handleLanguageChange(lang.id, "languageName", e.target.value)} className="flex-1 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                    <select value={lang.fluency} onChange={(e) => handleLanguageChange(lang.id, "fluency", e.target.value)} className="w-32 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-extrabold text-emerald-600">
                      <option value="Native / Bilingual">Native</option>
                      <option value="Fluent">Fluent</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Basic">Basic</option>
                    </select>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "language", id: lang.id, name: lang.languageName || "Language Entry" })} className="text-red-500 p-1 h-auto shrink-0">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* SECTION 4: Services Offered & Pricing */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec4")}>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>4. Services Offered & Pricing</span>
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec4"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
              {collapsedSections["sec4"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              <span>{collapsedSections["sec4"] ? "Expand +" : "Minimize -"}</span>
            </Button>
          </div>

          {!collapsedSections["sec4"] && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={handleAddService} className="text-xs border-emerald-300 text-emerald-600 rounded-xl px-3 py-1.5 font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Service Offering</span>
                </Button>
              </div>

              {servicesOffered.map((srv, idx) => (
                <div key={srv.id || idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-2.5">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Service #{idx + 1}</span>
                    <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                      {renderVisibilityToggle(srv.isVisible, () => toggleServiceVisibility(srv.id))}
                      <div className="flex items-center gap-1 shrink-0">
                        <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(servicesOffered, setServicesOffered, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" disabled={idx === servicesOffered.length - 1} onClick={() => moveItemDown(servicesOffered, setServicesOffered, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "service", id: srv.id, name: srv.title || "Service Offering" })} className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 h-auto rounded-lg shrink-0" title="Delete Entry">
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input type="text" placeholder="Service Title (e.g. Full-Stack Web App Development)" value={srv.title} onChange={(e) => handleServiceChange(srv.id, "title", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="text" placeholder="Pricing / Rate (e.g. $40/hr or $500/project)" value={srv.priceRate || ""} onChange={(e) => handleServiceChange(srv.id, "priceRate", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-emerald-600" />
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                      <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Accept Orders:</span>
                      <button type="button" onClick={() => handleServiceChange(srv.id, "isOpenToOrders", !(srv.isOpenToOrders ?? true))} className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border cursor-pointer ${srv.isOpenToOrders ?? true ? "bg-emerald-100 text-emerald-700 border-emerald-300" : "bg-red-100 text-red-700 border-red-300"}`}>
                        {srv.isOpenToOrders ?? true ? "Open" : "Paused"}
                      </button>
                    </div>
                  </div>

                  <textarea rows={2} placeholder="Service Description..." value={srv.description} onChange={(e) => handleServiceChange(srv.id, "description", e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold resize-none" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 5: Work Experience Timeline */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec5")}>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>5. Work Experience Timeline</span>
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec5"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
              {collapsedSections["sec5"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              <span>{collapsedSections["sec5"] ? "Expand +" : "Minimize -"}</span>
            </Button>
          </div>

          {!collapsedSections["sec5"] && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={handleAddExperience} className="text-xs border-emerald-300 text-emerald-600 rounded-xl px-3 py-1.5 font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Work Experience</span>
                </Button>
              </div>

              {experiences.map((exp, idx) => (
                <div key={exp.id || idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-2.5">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Experience #{idx + 1}</span>
                    <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                      {renderVisibilityToggle(exp.isVisible, () => toggleExperienceVisibility(exp.id))}
                      <div className="flex items-center gap-1 shrink-0">
                        <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(experiences, setExperiences, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" disabled={idx === experiences.length - 1} onClick={() => moveItemDown(experiences, setExperiences, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "experience", id: exp.id, name: exp.roleTitle || "Work Experience Entry" })} className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 h-auto rounded-lg shrink-0" title="Delete Entry">
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input type="text" placeholder="Company Name" value={exp.companyName} onChange={(e) => handleExperienceChange(exp.id, "companyName", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="text" placeholder="Job Title / Role" value={exp.roleTitle} onChange={(e) => handleExperienceChange(exp.id, "roleTitle", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="text" placeholder="Duration (e.g. Jan 2022 - Present)" value={exp.duration} onChange={(e) => handleExperienceChange(exp.id, "duration", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                  </div>

                  <textarea rows={3} placeholder="Key accomplishments and technical responsibilities..." value={exp.description} onChange={(e) => handleExperienceChange(exp.id, "description", e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold resize-none" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 6: Featured Projects */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec6")}>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>6. Featured Projects Grid & GitHub Links</span>
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec6"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
              {collapsedSections["sec6"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              <span>{collapsedSections["sec6"] ? "Expand +" : "Minimize -"}</span>
            </Button>
          </div>

          {!collapsedSections["sec6"] && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={handleAddCustomProject} className="text-xs border-emerald-300 text-emerald-600 rounded-xl px-3 py-1.5 font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Project</span>
                </Button>
              </div>

              {customProjects.map((proj, idx) => (
                <div key={proj.id || idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-2.5">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Project #{idx + 1}</span>
                    <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                      {renderVisibilityToggle(proj.isVisible, () => toggleCustomProjectVisibility(proj.id))}
                      <div className="flex items-center gap-1 shrink-0">
                        <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(customProjects, setCustomProjects, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" disabled={idx === customProjects.length - 1} onClick={() => moveItemDown(customProjects, setCustomProjects, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "project", id: proj.id, name: proj.title || "Project Entry" })} className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 h-auto rounded-lg shrink-0" title="Delete Entry">
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input type="text" placeholder="Project Title" value={proj.title} onChange={(e) => handleCustomProjectChange(proj.id, "title", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="url" placeholder="GitHub Repo URL" value={proj.githubUrl || ""} onChange={(e) => handleCustomProjectChange(proj.id, "githubUrl", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                    <input type="url" placeholder="Live Demo Website URL" value={proj.liveDemoUrl || ""} onChange={(e) => handleCustomProjectChange(proj.id, "liveDemoUrl", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-emerald-600" />
                  </div>

                  <input type="text" placeholder="Technologies Used (e.g. Next.js, Firebase, Tailwind)" value={proj.technologies || ""} onChange={(e) => handleCustomProjectChange(proj.id, "technologies", e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                  <textarea rows={3} placeholder="Project overview, architecture, and feature highlights..." value={proj.description} onChange={(e) => handleCustomProjectChange(proj.id, "description", e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold resize-none" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3 Distinct Certification Sections */}
        {/* 7. Learning Foundational Certificates */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec7")}>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>{builderCms.learningCertsTitle || builderCms.certificatesSectionTitle || "7. Learning Foundational Certificates & Credentials"}</span>
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec7"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0">
              {collapsedSections["sec7"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              <span>{collapsedSections["sec7"] ? "Expand +" : "Minimize -"}</span>
            </Button>
          </div>

          {!collapsedSections["sec7"] && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={handleAddLearningCert} className="text-xs border-emerald-300 text-emerald-600 rounded-xl px-3 py-1.5 font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Foundational Cert</span>
                </Button>
              </div>

              {learningCertifications.map((cert, idx) => (
                <div key={cert.id || idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-2.5">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Foundational Cert #{idx + 1}</span>
                    <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                      {renderVisibilityToggle(cert.isVisible, () => toggleLearningCertVisibility(cert.id))}
                      <div className="flex items-center gap-1 shrink-0">
                        <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(learningCertifications, setLearningCertifications, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" disabled={idx === learningCertifications.length - 1} onClick={() => moveItemDown(learningCertifications, setLearningCertifications, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "learningCert", id: cert.id, name: cert.title || "Learning Certificate Entry" })} className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 h-auto rounded-lg shrink-0" title="Delete Entry">
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input type="text" placeholder="Certificate Title" value={cert.title} onChange={(e) => handleLearningCertChange(cert.id, "title", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="text" placeholder="Issuing Organization (e.g. Coursera, Udemy)" value={cert.issuer} onChange={(e) => handleLearningCertChange(cert.id, "issuer", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="url" placeholder="Credential Verification URL" value={cert.credentialUrl || ""} onChange={(e) => handleLearningCertChange(cert.id, "credentialUrl", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                    <div className="space-y-1">
                      <input type="url" placeholder="Certificate Image or PDF URL (Google Drive Share Link)" value={cert.certificateImageUrl || ""} onChange={(e) => handleLearningCertChange(cert.id, "certificateImageUrl", e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-emerald-600" />
                      <GoogleDriveHelpLink />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 8. Achievements Certificates */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec8")}>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{builderCms.achievementCertsTitle || "8. Achievements Certificates"}</span>
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec8"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-amber-600 dark:text-amber-400 flex items-center gap-1 shrink-0">
              {collapsedSections["sec8"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              <span>{collapsedSections["sec8"] ? "Expand +" : "Minimize -"}</span>
            </Button>
          </div>

          {!collapsedSections["sec8"] && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={handleAddAchievementCert} className="text-xs border-amber-300 text-amber-600 rounded-xl px-3 py-1.5 font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Achievement Cert</span>
                </Button>
              </div>

              {achievementCertifications.map((cert, idx) => (
                <div key={cert.id || idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-2.5">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">Achievement Cert #{idx + 1}</span>
                    <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                      {renderVisibilityToggle(cert.isVisible, () => toggleAchievementCertVisibility(cert.id))}
                      <div className="flex items-center gap-1 shrink-0">
                        <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(achievementCertifications, setAchievementCertifications, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" disabled={idx === achievementCertifications.length - 1} onClick={() => moveItemDown(achievementCertifications, setAchievementCertifications, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "achievementCert", id: cert.id, name: cert.title || "Achievement Certificate Entry" })} className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 h-auto rounded-lg shrink-0" title="Delete Entry">
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input type="text" placeholder="Achievement Title (e.g. Hackathon Winner)" value={cert.title} onChange={(e) => handleAchievementCertChange(cert.id, "title", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="text" placeholder="Issuing Organization / Event" value={cert.issuer} onChange={(e) => handleAchievementCertChange(cert.id, "issuer", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="url" placeholder="Credential Verification URL" value={cert.credentialUrl || ""} onChange={(e) => handleAchievementCertChange(cert.id, "credentialUrl", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                    <div className="space-y-1">
                      <input type="url" placeholder="Certificate Image or PDF URL (Google Drive Share Link)" value={cert.certificateImageUrl || ""} onChange={(e) => handleAchievementCertChange(cert.id, "certificateImageUrl", e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-emerald-600" />
                      <GoogleDriveHelpLink />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 9. Professional Certifications */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2 cursor-pointer select-none" onClick={() => toggleSectionCollapse("sec9")}>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-purple-500 shrink-0" />
              <span>{builderCms.professionalCertsTitle || "9. Professional Certifications"}</span>
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); toggleSectionCollapse("sec9"); }} className="h-7 px-2.5 text-[11px] font-bold rounded-xl border-zinc-200 dark:border-zinc-800 text-purple-600 dark:text-purple-400 flex items-center gap-1 shrink-0">
              {collapsedSections["sec9"] ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              <span>{collapsedSections["sec9"] ? "Expand +" : "Minimize -"}</span>
            </Button>
          </div>

          {!collapsedSections["sec9"] && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={handleAddProfessionalCert} className="text-xs border-purple-300 text-purple-600 rounded-xl px-3 py-1.5 font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Professional Cert</span>
                </Button>
              </div>

              {professionalCertifications.map((cert, idx) => (
                <div key={cert.id || idx} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-200/60 dark:border-zinc-800/60 pb-2.5">
                    <span className="text-xs font-bold text-purple-600 dark:text-purple-400">Professional Cert #{idx + 1}</span>
                    <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                      {renderVisibilityToggle(cert.isVisible, () => toggleProfessionalCertVisibility(cert.id))}
                      <div className="flex items-center gap-1 shrink-0">
                        <Button type="button" variant="ghost" size="sm" disabled={idx === 0} onClick={() => moveItemUp(professionalCertifications, setProfessionalCertifications, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" disabled={idx === professionalCertifications.length - 1} onClick={() => moveItemDown(professionalCertifications, setProfessionalCertifications, idx)} className="p-1 h-auto text-zinc-500 hover:text-emerald-600">
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteConfirmTarget({ type: "professionalCert", id: cert.id, name: cert.title || "Professional Certification Entry" })} className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 h-auto rounded-lg shrink-0" title="Delete Entry">
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input type="text" placeholder="Professional Certification Title (e.g. AWS Solutions Architect)" value={cert.title} onChange={(e) => handleProfessionalCertChange(cert.id, "title", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="text" placeholder="Issuing Body (e.g. Amazon Web Services, Google Cloud)" value={cert.issuer} onChange={(e) => handleProfessionalCertChange(cert.id, "issuer", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold" />
                    <input type="url" placeholder="Credential Verification URL" value={cert.credentialUrl || ""} onChange={(e) => handleProfessionalCertChange(cert.id, "credentialUrl", e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold" />
                    <div className="space-y-1">
                      <input type="url" placeholder="Certificate Image or PDF URL (Google Drive Share Link)" value={cert.certificateImageUrl || ""} onChange={(e) => handleProfessionalCertChange(cert.id, "certificateImageUrl", e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-emerald-600" />
                      <GoogleDriveHelpLink />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Declaration Checkbox */}
      <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-3">
        <label className="flex items-start gap-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={isDeclared}
            onChange={(e) => setIsDeclared(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
          />
          <span>
            I hereby declare that all academic qualification marks, years, institution details, work experiences, and credentials provided above are accurate and truthful to the best of my knowledge.
          </span>
        </label>
      </div>

      {/* Dual Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
        <Button
          type="button"
          onClick={handleSaveDraftSilently}
          disabled={saving}
          variant="outline"
          className="w-full sm:w-auto font-extrabold text-xs px-6 py-3 rounded-2xl border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center gap-2"
        >
          <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Save Draft</span>
        </Button>

        <Button
          type="submit"
          disabled={saving || !isDeclared}
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs px-8 py-3 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
        >
          <UploadCloud className="w-4 h-4 shrink-0" />
          <span>
            {saving
              ? "Saving Portfolio..."
              : portfolioStatus === "approved"
              ? "Submit & Update Portfolio"
              : "Submit Portfolio for Approval"}
          </span>
        </Button>
      </div>
    </form>
  );
}
