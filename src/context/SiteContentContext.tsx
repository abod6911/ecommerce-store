"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  INSTRUCTOR_INFO,
  BOOKS_DATA,
  COURSES_DATA,
  TRAINING_TRACKS_DATA,
  CONSULTATION_SERVICES,
  MEDIA_FEATURES_DATA,
  BookItem,
  CourseItem,
  TrainingTrackItem,
  ConsultationService,
  MediaFeatureItem,
} from "@/data/mockData";
import { safeStorageGet, safeStorageRemove, safeStorageSet, sanitizeSafeUrl } from "@/lib/security";

export interface CustomBlockItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface AnnouncementItem {
  id: string;
  type: "MEETING" | "EVENT" | "COURSE" | "NOTICE";
  title: string;
  dateLabel: string;
  timeLabel: string;
  locationLabel: string;
  details: string;
  ctaLabel: string;
  ctaHref: string;
  isActive: boolean;
}

export interface SiteStatItem {
  id: string;
  label: string;
  sublabel: string;
  value: number;
  prefix: string;
  suffix: string;
  decimals: number;
}

export interface SiteSocials {
  instagram: string;
  threads: string;
  snapchat: string;
  twitter: string;
  tiktok: string;
  youtube: string;
  linkedin: string;
}

export interface VisibleSectionsMap {
  announcements: boolean;
  mediaMarquee: boolean;
  books: boolean;
  courses: boolean;
  services: boolean;
  booking: boolean;
  about: boolean;
  mediaFeatures: boolean;
  customBlocks: boolean;
}

export interface SiteSettings {
  brandName: string;
  brandTitle: string;
  brandBadge: string;
  workingHours: string;
  footerDescription: string;
  heroImage: string;
  aboutImage: string;
  sitePaused: boolean;
  pauseBannerText: string;
  bookingEnabled: boolean;
  visibleSections: VisibleSectionsMap;
}

export interface SiteContentState {
  hero: {
    headlineLine1: string;
    headlineLine2: string;
    subheadline: string;
    accreditation: string;
    slogan: string;
    phone: string;
    whatsappNumber: string;
    email: string;
    location: string;
    aboutBio: string;
  };
  consultationPricing: {
    basePrice: number;
    extraHourPrice: number;
    baseDurationLabel: string;
    inPersonSlots: string[];
    onlineSlots: string[];
  };
  socials: SiteSocials;
  stats: SiteStatItem[];
  mediaFeatures: MediaFeatureItem[];
  settings: SiteSettings;
  books: BookItem[];
  courses: CourseItem[];
  services: TrainingTrackItem[];
  consultations: ConsultationService[];
  customBlocks: CustomBlockItem[];
  announcements: AnnouncementItem[];
}

export const DEFAULT_VISIBLE_SECTIONS: VisibleSectionsMap = {
  announcements: true,
  mediaMarquee: true,
  books: true,
  courses: true,
  services: true,
  booking: true,
  about: true,
  mediaFeatures: true,
  customBlocks: true,
};

export const DEFAULT_STATS: SiteStatItem[] = [
  {
    id: "stat-trainees",
    label: "متدرب ومستفيد",
    sublabel: "في برامج التسويق والمبيعات",
    value: 5000,
    prefix: "+",
    suffix: "",
    decimals: 0,
  },
  {
    id: "stat-years",
    label: "عاماً من الخبرة العملية",
    sublabel: "استشارات وتدريب في السوق السعودي",
    value: 20,
    prefix: "+",
    suffix: "",
    decimals: 0,
  },
  {
    id: "stat-satisfaction",
    label: "نسبة رضا العملاء",
    sublabel: "تقييمات الجلسات والدورات التدريبية",
    value: 98.7,
    prefix: "",
    suffix: "%",
    decimals: 1,
  },
];

export const DEFAULT_SOCIALS: SiteSocials = {
  instagram: INSTRUCTOR_INFO.socials.instagram || "",
  threads: INSTRUCTOR_INFO.socials.threads || "",
  snapchat: INSTRUCTOR_INFO.socials.snapchat || "",
  twitter: "",
  tiktok: "",
  youtube: "",
  linkedin: "",
};

export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "أحمد الشوا",
  brandTitle: "مستشار ومدرب تسويق رقمي",
  brandBadge: "TVTC معتمد",
  workingHours: "متاح للمواعيد والاستشارات: السبت - الخميس",
  footerDescription:
    "منصة استشارية وتدريبية متخصصة في التسويق الرقمي وتطوير المبيعات وبناء المشاريع في السوق السعودي.",
  heroImage: "/images/ahmed-alshawa-hero.jpg",
  aboutImage: "/images/ahmed-alshawa-about.jpg",
  sitePaused: false,
  pauseBannerText: "",
  bookingEnabled: true,
  visibleSections: DEFAULT_VISIBLE_SECTIONS,
};

export const DEFAULT_IN_PERSON_SLOTS = ["11:00 ص", "04:30 م", "06:00 م", "08:30 م"];
export const DEFAULT_ONLINE_SLOTS = ["10:30 ص", "03:00 م", "05:15 م", "07:30 م", "09:00 م"];

const DEFAULT_SITE_CONTENT: SiteContentState = {
  hero: {
    headlineLine1: "أحمد الشوا",
    headlineLine2: "التسويق أساس نجاح أي مشروع",
    subheadline:
      "خبرة عملية تتجاوز عشرين عاماً في صياغة الخطط التسويقية، تأهيل فرق المبيعات، وتقديم الاستشارات التنفيذية لأصحاب المشاريع في المملكة العربية السعودية.",
    accreditation: INSTRUCTOR_INFO.accreditation,
    slogan: INSTRUCTOR_INFO.slogan,
    phone: INSTRUCTOR_INFO.phone,
    whatsappNumber: INSTRUCTOR_INFO.whatsappNumber,
    email: INSTRUCTOR_INFO.email,
    location: INSTRUCTOR_INFO.location,
    aboutBio: INSTRUCTOR_INFO.bio,
  },
  consultationPricing: {
    basePrice: 800,
    extraHourPrice: 200,
    baseDurationLabel: "ساعتين",
    inPersonSlots: DEFAULT_IN_PERSON_SLOTS,
    onlineSlots: DEFAULT_ONLINE_SLOTS,
  },
  socials: DEFAULT_SOCIALS,
  stats: DEFAULT_STATS,
  mediaFeatures: MEDIA_FEATURES_DATA,
  settings: DEFAULT_SETTINGS,
  books: BOOKS_DATA,
  courses: COURSES_DATA,
  services: TRAINING_TRACKS_DATA,
  consultations: CONSULTATION_SERVICES,
  customBlocks: [],
  announcements: [],
};

const STORAGE_KEY = "alshawa_site_content_v1";

interface SiteContentContextType {
  content: SiteContentState;
  isLoaded: boolean;
  isCloudSynced: boolean;
  hasUnsavedChanges: boolean;
  lastSavedAt: string | null;
  updateHero: (hero: Partial<SiteContentState["hero"]>) => void;
  updateConsultationPricing: (pricing: Partial<SiteContentState["consultationPricing"]>) => void;
  updateSocials: (socials: Partial<SiteSocials>) => void;
  updateSettings: (settings: Partial<SiteSettings>) => void;
  updateVisibleSections: (patch: Partial<VisibleSectionsMap>) => void;
  setStats: (stats: SiteStatItem[]) => void;
  setMediaFeatures: (items: MediaFeatureItem[]) => void;
  setBooks: (books: BookItem[]) => void;
  setCourses: (courses: CourseItem[]) => void;
  setServices: (services: TrainingTrackItem[]) => void;
  setConsultations: (consultations: ConsultationService[]) => void;
  setCustomBlocks: (blocks: CustomBlockItem[]) => void;
  setAnnouncements: (announcements: AnnouncementItem[]) => void;
  importContentJson: (rawJson: string) => { success: boolean; error?: string };
  exportContentJson: () => string;
  saveToCloudNow: () => Promise<{ success: boolean; error?: string }>;
  resetToDefaults: () => void;
}

const SiteContentContext = createContext<SiteContentContextType | undefined>(undefined);

function mergeWithDefaults(parsed: any): SiteContentState {
  const incomingSettings = parsed?.settings || {};
  const incomingPricing = parsed?.consultationPricing || {};
  return {
    ...DEFAULT_SITE_CONTENT,
    ...parsed,
    hero: { ...DEFAULT_SITE_CONTENT.hero, ...(parsed?.hero || {}) },
    consultationPricing: {
      ...DEFAULT_SITE_CONTENT.consultationPricing,
      ...incomingPricing,
      inPersonSlots:
        Array.isArray(incomingPricing.inPersonSlots) && incomingPricing.inPersonSlots.length > 0
          ? incomingPricing.inPersonSlots
          : DEFAULT_IN_PERSON_SLOTS,
      onlineSlots:
        Array.isArray(incomingPricing.onlineSlots) && incomingPricing.onlineSlots.length > 0
          ? incomingPricing.onlineSlots
          : DEFAULT_ONLINE_SLOTS,
    },
    socials: {
      instagram: sanitizeSafeUrl(parsed?.socials?.instagram ?? DEFAULT_SOCIALS.instagram, ""),
      threads: sanitizeSafeUrl(parsed?.socials?.threads ?? DEFAULT_SOCIALS.threads, ""),
      snapchat: sanitizeSafeUrl(parsed?.socials?.snapchat ?? DEFAULT_SOCIALS.snapchat, ""),
      twitter: sanitizeSafeUrl(parsed?.socials?.twitter ?? DEFAULT_SOCIALS.twitter, ""),
      tiktok: sanitizeSafeUrl(parsed?.socials?.tiktok ?? DEFAULT_SOCIALS.tiktok, ""),
      youtube: sanitizeSafeUrl(parsed?.socials?.youtube ?? DEFAULT_SOCIALS.youtube, ""),
      linkedin: sanitizeSafeUrl(parsed?.socials?.linkedin ?? DEFAULT_SOCIALS.linkedin, ""),
    },
    stats:
      Array.isArray(parsed?.stats) && parsed.stats.length > 0
        ? parsed.stats
        : DEFAULT_STATS,
    mediaFeatures:
      Array.isArray(parsed?.mediaFeatures) && parsed.mediaFeatures.length > 0
        ? parsed.mediaFeatures
        : MEDIA_FEATURES_DATA,
    settings: {
      ...DEFAULT_SETTINGS,
      ...incomingSettings,
      visibleSections: {
        ...DEFAULT_VISIBLE_SECTIONS,
        ...(incomingSettings?.visibleSections || {}),
      },
    },
    books:
      Array.isArray(parsed?.books) && parsed.books.length > 0
        ? parsed.books
        : DEFAULT_SITE_CONTENT.books,
    courses:
      Array.isArray(parsed?.courses) && parsed.courses.length > 0
        ? parsed.courses
        : DEFAULT_SITE_CONTENT.courses,
    services:
      Array.isArray(parsed?.services) && parsed.services.length > 0
        ? parsed.services
        : DEFAULT_SITE_CONTENT.services,
    consultations: Array.isArray(parsed?.consultations)
      ? parsed.consultations
      : DEFAULT_SITE_CONTENT.consultations,
    customBlocks: Array.isArray(parsed?.customBlocks)
      ? parsed.customBlocks.map((b: any) => ({
          ...b,
          ctaHref: sanitizeSafeUrl(b?.ctaHref, "/#booking"),
        }))
      : [],
    announcements: Array.isArray(parsed?.announcements)
      ? parsed.announcements.map((a: any) => ({
          ...a,
          ctaHref: sanitizeSafeUrl(a?.ctaHref, "/#booking"),
        }))
      : [],
  };
}

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<SiteContentState>(DEFAULT_SITE_CONTENT);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      if (typeof window !== "undefined") {
        const local = safeStorageGet<any>(window.localStorage, STORAGE_KEY, null);
        if (local && active) {
          setContent(mergeWithDefaults(local));
        }
      }

      if (isSupabaseConfigured) {
        try {
          const { data, error } = await (supabase.from("site_content") as any)
            .select("data, updated_at")
            .eq("id", "main")
            .maybeSingle();

          if (!error && data?.data && active) {
            const merged = mergeWithDefaults(data.data);
            setContent(merged);
            setIsCloudSynced(true);
            setLastSavedAt(data.updated_at || null);
            safeStorageSet(window.localStorage, STORAGE_KEY, merged);
          }
        } catch (err) {
          console.warn("Cloud site content sync skipped:", err);
        }
      }

      if (active) setIsLoaded(true);
    };

    loadInitial();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setContent(mergeWithDefaults(JSON.parse(e.newValue)));
        } catch {}
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const persist = (next: SiteContentState) => {
    setContent(next);
    setHasUnsavedChanges(true);
    setLastSavedAt(new Date().toISOString());
    if (typeof window !== "undefined") {
      safeStorageSet(window.localStorage, STORAGE_KEY, next);
    }
  };

  const saveToCloudNow = async (): Promise<{ success: boolean; error?: string }> => {
    if (typeof window !== "undefined") {
      safeStorageSet(window.localStorage, STORAGE_KEY, content);
    }

    if (!isSupabaseConfigured) {
      setIsCloudSynced(false);
      setHasUnsavedChanges(false);
      setLastSavedAt(new Date().toISOString());
      return { success: true };
    }

    try {
      const { error } = await (supabase.from("site_content") as any).upsert({
        id: "main",
        data: content,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        return {
          success: false,
          error: "تم الحفظ محلياً، لكن تعذرت المزامنة مع قاعدة البيانات. تأكد من صلاحيات المدير.",
        };
      }
      setIsCloudSynced(true);
      setHasUnsavedChanges(false);
      setLastSavedAt(new Date().toISOString());
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || "تعذر الاتصال بقاعدة البيانات." };
    }
  };

  const exportContentJson = () => JSON.stringify(content, null, 2);

  const importContentJson = (rawJson: string): { success: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== "object") {
        return { success: false, error: "صيغة الملف غير صالحة." };
      }
      const merged = mergeWithDefaults(parsed);
      persist(merged);
      return { success: true };
    } catch {
      return { success: false, error: "تعذر قراءة ملف JSON. تأكد من سلامة الملف." };
    }
  };

  const updateHero = (hero: Partial<SiteContentState["hero"]>) => {
    persist({ ...content, hero: { ...content.hero, ...hero } });
  };

  const updateConsultationPricing = (
    pricing: Partial<SiteContentState["consultationPricing"]>
  ) => {
    persist({
      ...content,
      consultationPricing: { ...content.consultationPricing, ...pricing },
    });
  };

  const updateSocials = (socials: Partial<SiteSocials>) => {
    persist({ ...content, socials: { ...content.socials, ...socials } });
  };

  const updateSettings = (settings: Partial<SiteSettings>) => {
    persist({
      ...content,
      settings: {
        ...content.settings,
        ...settings,
        visibleSections: {
          ...content.settings.visibleSections,
          ...(settings.visibleSections || {}),
        },
      },
    });
  };

  const updateVisibleSections = (patch: Partial<VisibleSectionsMap>) => {
    persist({
      ...content,
      settings: {
        ...content.settings,
        visibleSections: {
          ...content.settings.visibleSections,
          ...patch,
        },
      },
    });
  };

  const setStats = (stats: SiteStatItem[]) => persist({ ...content, stats });
  const setMediaFeatures = (mediaFeatures: MediaFeatureItem[]) =>
    persist({ ...content, mediaFeatures });
  const setBooks = (books: BookItem[]) => persist({ ...content, books });
  const setCourses = (courses: CourseItem[]) => persist({ ...content, courses });
  const setServices = (services: TrainingTrackItem[]) => persist({ ...content, services });
  const setConsultations = (consultations: ConsultationService[]) =>
    persist({ ...content, consultations });
  const setCustomBlocks = (customBlocks: CustomBlockItem[]) =>
    persist({ ...content, customBlocks });
  const setAnnouncements = (announcements: AnnouncementItem[]) =>
    persist({ ...content, announcements });

  const resetToDefaults = () => {
    setContent(DEFAULT_SITE_CONTENT);
    setHasUnsavedChanges(false);
    if (typeof window !== "undefined") {
      safeStorageRemove(window.localStorage, STORAGE_KEY);
    }
  };

  return (
    <SiteContentContext.Provider
      value={{
        content,
        isLoaded,
        isCloudSynced,
        hasUnsavedChanges,
        lastSavedAt,
        updateHero,
        updateConsultationPricing,
        updateSocials,
        updateSettings,
        updateVisibleSections,
        setStats,
        setMediaFeatures,
        setBooks,
        setCourses,
        setServices,
        setConsultations,
        setCustomBlocks,
        setAnnouncements,
        importContentJson,
        exportContentJson,
        saveToCloudNow,
        resetToDefaults,
      }}
    >
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    throw new Error("useSiteContent must be used within a SiteContentProvider");
  }
  return ctx;
}
