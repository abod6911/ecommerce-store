"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  INSTRUCTOR_INFO,
  BOOKS_DATA,
  COURSES_DATA,
  TRAINING_TRACKS_DATA,
  CONSULTATION_SERVICES,
  BookItem,
  CourseItem,
  TrainingTrackItem,
  ConsultationService,
} from "@/data/mockData";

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
  };
  books: BookItem[];
  courses: CourseItem[];
  services: TrainingTrackItem[];
  consultations: ConsultationService[];
  customBlocks: CustomBlockItem[];
  announcements: AnnouncementItem[];
}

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
  },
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
  lastSavedAt: string | null;
  updateHero: (hero: Partial<SiteContentState["hero"]>) => void;
  updateConsultationPricing: (pricing: Partial<SiteContentState["consultationPricing"]>) => void;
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
  return {
    ...DEFAULT_SITE_CONTENT,
    ...parsed,
    hero: { ...DEFAULT_SITE_CONTENT.hero, ...(parsed?.hero || {}) },
    consultationPricing: {
      ...DEFAULT_SITE_CONTENT.consultationPricing,
      ...(parsed?.consultationPricing || {}),
    },
    books: Array.isArray(parsed?.books) && parsed.books.length > 0 ? parsed.books : DEFAULT_SITE_CONTENT.books,
    courses: Array.isArray(parsed?.courses) && parsed.courses.length > 0 ? parsed.courses : DEFAULT_SITE_CONTENT.courses,
    services: Array.isArray(parsed?.services) && parsed.services.length > 0 ? parsed.services : DEFAULT_SITE_CONTENT.services,
    consultations: Array.isArray(parsed?.consultations)
      ? parsed.consultations
      : DEFAULT_SITE_CONTENT.consultations,
    customBlocks: Array.isArray(parsed?.customBlocks) ? parsed.customBlocks : [],
    announcements: Array.isArray(parsed?.announcements) ? parsed.announcements : [],
  };
}

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<SiteContentState>(DEFAULT_SITE_CONTENT);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      // 1. Load local cache immediately for instant paint
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          setContent(mergeWithDefaults(JSON.parse(raw)));
        }
      } catch (e) {
        console.warn("Failed to load site content from storage:", e);
      }

      // 2. If Supabase is configured, pull latest published content for all visitors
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
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            } catch {}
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
    setLastSavedAt(new Date().toISOString());
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.warn("Failed to save site content:", e);
    }
  };

  const saveToCloudNow = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    } catch {}

    if (!isSupabaseConfigured) {
      setIsCloudSynced(false);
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
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  return (
    <SiteContentContext.Provider
      value={{
        content,
        isLoaded,
        isCloudSynced,
        lastSavedAt,
        updateHero,
        updateConsultationPricing,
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
