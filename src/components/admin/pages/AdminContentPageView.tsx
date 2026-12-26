"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import {
  useSiteContent,
  CustomBlockItem,
  AnnouncementItem,
  VisibleSectionsMap,
  SiteStatItem,
} from "@/context/SiteContentContext";
import { useAdmin } from "@/context/AdminContext";
import { BookItem, CourseItem, TrainingTrackItem, MediaFeatureItem } from "@/data/mockData";
import { getAssetPath } from "@/lib/utils";
import { MAX_IMPORT_JSON_BYTES } from "@/lib/security";
import {
  Save,
  Plus,
  Trash2,
  RotateCcw,
  BookOpen,
  GraduationCap,
  Briefcase,
  Calendar,
  Layout,
  CheckCircle2,
  Megaphone,
  Download,
  Upload,
  ExternalLink,
  AlertCircle,
  Eye,
  EyeOff,
  Phone,
  Tv,
  SlidersHorizontal,
  Lock,
  Info,
} from "lucide-react";

type TabKey =
  | "announcements"
  | "hero"
  | "contact"
  | "books"
  | "courses"
  | "services"
  | "consultations"
  | "media"
  | "settings";

const VALID_TABS: TabKey[] = [
  "announcements",
  "hero",
  "contact",
  "books",
  "courses",
  "services",
  "consultations",
  "media",
  "settings",
];

const IMAGE_PRESETS = [
  { label: "صورة المستشار الرئيسية", value: "/images/ahmed-alshawa-hero.jpg" },
  { label: "صورة المستشار — نبذة", value: "/images/ahmed-alshawa-about.jpg" },
  { label: "صورة المستشار — تدريب", value: "/images/ahmed-alshawa-coaching.jpg" },
  { label: "صورة المستشار — ورشة عمل", value: "/images/ahmed-alshawa-workshop.jpg" },
  { label: "غلاف كتاب — استراتيجيات التسويق", value: "/images/book-marketing-strategies.jpg" },
  { label: "غلاف كتاب — سيكولوجية المبيعات", value: "/images/book-psychology-sales.jpg" },
  { label: "صورة دورة — التسويق الرقمي", value: "/images/course-digital-marketing.jpg" },
  { label: "صورة دورة — مهارات المبيعات", value: "/images/course-sales-mastery.jpg" },
];

const SERVICE_ICONS = [
  { label: "تواصل اجتماعي", value: "Share2" },
  { label: "حملات إعلانية", value: "Megaphone" },
  { label: "كتب ومؤلفين", value: "BookOpen" },
  { label: "عيادات ومراكز طبية", value: "Stethoscope" },
  { label: "خدمات عامة", value: "Award" },
];

const TYPE_LABELS: Record<AnnouncementItem["type"], string> = {
  MEETING: "اجتماع قادم",
  EVENT: "لقاء مباشر",
  COURSE: "إعلان دورة",
  NOTICE: "تنويه هام",
};

const SECTION_TOGGLES: Array<{ key: keyof VisibleSectionsMap; label: string; desc: string }> = [
  { key: "mediaMarquee", label: "شريط الجهات الإعلامية", desc: "الشريط المتحرك أسفل الواجهة الرئيسية" },
  { key: "announcements", label: "قسم الإعلانات واللقاءات", desc: "بطاقات المواعيد والتنويهات الهامة" },
  { key: "books", label: "متجر الكتب", desc: "عرض الكتب المطبوعة وإضافتها للسلة" },
  { key: "courses", label: "الدورات التدريبية", desc: "بطاقات البرامج والدورات المتخصصة" },
  { key: "services", label: "الخدمات التسويقية", desc: "إدارة الحسابات، الحملات، الكتب، والعيادات" },
  { key: "booking", label: "حجز الاستشارات", desc: "نموذج اختيار نوع الجلسة والموعد" },
  { key: "about", label: "نبذة عن المستشار", desc: "القصة الشخصية والاعتمادات" },
  { key: "mediaFeatures", label: "الظهور الإعلامي", desc: "استضافات التلفزيون والإذاعة" },
  { key: "customBlocks", label: "الأقسام المضافة يدوياً", desc: "أي بطاقات خاصة أضفتها أسفل الصفحة" },
];

const INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-xs sm:text-sm text-[#F5F2EB] placeholder:text-stone-500 focus:outline-none focus:border-brand-amber-500/60 transition-colors";
const LABEL_CLASS = "text-xs font-semibold text-stone-300 block";
const CARD_CLASS =
  "rounded-2xl bg-brand-dark-900 border border-white/[0.08] p-5 sm:p-6 space-y-5";

function TabHint({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-brand-emerald-950/60 border border-brand-emerald-500/20 px-4 py-3 text-xs text-stone-200 flex items-center gap-2.5">
      <Info className="w-4 h-4 text-brand-emerald-300 shrink-0" />
      <span>{text}</span>
    </div>
  );
}

export default function AdminContentPageView() {
  const {
    content,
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
    setCustomBlocks,
    setAnnouncements,
    importContentJson,
    exportContentJson,
    saveToCloudNow,
    resetToDefaults,
  } = useSiteContent();

  const { isCloudConnected, usingDefaultPassphrase, changeLocalPassphrase } = useAdmin();

  const [activeTab, setActiveTab] = useState<TabKey>("announcements");
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Local passphrase change form
  const [currentPass, setCurrentPass] = useState("");
  const [nextPass, setNextPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passMsg, setPassMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Read ?tab=... safely without useSearchParams() to keep static export 100% green
  useEffect(() => {
    if (typeof window === "undefined") return;
    const param = new URLSearchParams(window.location.search).get("tab") as TabKey | null;
    if (param && VALID_TABS.includes(param)) {
      setActiveTab(param);
    }
  }, []);

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const handlePublishAll = async () => {
    setIsSavingCloud(true);
    const res = await saveToCloudNow();
    setIsSavingCloud(false);
    if (res.success) {
      showNotice(
        isCloudSynced
          ? "تم حفظ ونشر جميع التعديلات على الموقع وقاعدة البيانات."
          : "تم حفظ التعديلات محلياً وتطبيقها فوراً على هذا المتصفح."
      );
    } else {
      showNotice(res.error || "تعذر حفظ التعديلات.", "error");
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([exportContentJson()], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `alshawa-site-content-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotice("تم تنزيل نسخة احتياطية من محتوى الموقع.");
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      showNotice("يُسمح فقط باستيراد ملفات JSON بصيغة .json.", "error");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMPORT_JSON_BYTES) {
      showNotice("حجم الملف يتجاوز الحد الأقصى المسموح (1 ميجابايت).", "error");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = importContentJson(String(reader.result || ""));
      if (res.success) {
        showNotice("تم استيراد محتوى الموقع وتطبيقه بنجاح.");
      } else {
        showNotice(res.error || "ملف غير صالح.", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handlePassphraseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (nextPass !== confirmPass) {
      setPassMsg({ type: "error", text: "كلمتا المرور الجديدتان غير متطابقتين." });
      return;
    }
    const res = await changeLocalPassphrase(currentPass, nextPass);
    if (res.success) {
      setCurrentPass("");
      setNextPass("");
      setConfirmPass("");
      setPassMsg({ type: "success", text: "تم تحديث كلمة مرور لوحة التحكم بنجاح." });
    } else {
      setPassMsg({ type: "error", text: res.error || "تعذر تغيير كلمة المرور." });
    }
  };

  // Add item helpers
  const handleAddAnnouncement = () => {
    const item: AnnouncementItem = {
      id: `ann-${Date.now()}`,
      type: "MEETING",
      title: "لقاء جديد مع المستشار أحمد الشوا",
      dateLabel: "الخميس القادم",
      timeLabel: "08:00 مساءً بتوقيت مكة",
      locationLabel: "عن بُعد عبر Zoom",
      details: "اكتب تفاصيل اللقاء أو الإعلان هنا ليظهر في الصفحة الرئيسية.",
      ctaLabel: "احجز مقعدك الآن",
      ctaHref: "/#booking",
      isActive: true,
    };
    setAnnouncements([item, ...(content.announcements || [])]);
    showNotice("تمت إضافة الإعلان الجديد.");
  };

  const handleAddBook = () => {
    const item: BookItem = {
      id: `book-${Date.now()}`,
      slug: `book-${Date.now()}`,
      title: "عنوان الكتاب الجديد",
      subtitle: "وصف مختصر يظهر أسفل العنوان",
      tagline: "إصدار مطبوع",
      description: "اكتب نبذة واضحة عن محتوى الكتاب والفائدة التي سيحصل عليها القارئ.",
      price: 50,
      originalPrice: 50,
      type: "PHYSICAL_BOOK",
      coverImage: "/images/book-marketing-strategies.jpg",
      rating: 5,
      reviewCount: 0,
      pagesCount: 180,
      isbn: "978-603-0000-00-0",
      stockQuantity: 100,
      isBestseller: false,
      features: ["نسخة ورقية مطبوعة بجودة عالية", "توصيل داخل جدة وشحن لكافة المدن"],
      samplePdfUrl: "#",
    };
    setBooks([...content.books, item]);
    showNotice("تمت إضافة كتاب جديد.");
  };

  const handleAddCourse = () => {
    const item: CourseItem = {
      id: `course-${Date.now()}`,
      slug: `course-${Date.now()}`,
      title: "اسم الدورة التدريبية الجديدة",
      subtitle: "نبذة مختصرة عن البرنامج",
      description: "اكتب وصف الدورة والمحاور الأساسية التي تغطيها.",
      price: 400,
      originalPrice: 400,
      thumbnail: "/images/course-digital-marketing.jpg",
      trailerVideoUrl: "",
      level: "شامل لجميع المستويات",
      durationHours: 6,
      studentsCount: 0,
      rating: 5,
      reviewCount: 0,
      certificate: true,
      drmProtected: true,
      isFeatured: false,
      badge: "دورة تدريبية",
      whatYouWillLearn: ["تطبيق عملي مباشر", "خطة عمل قابلة للتنفيذ", "شهادة إتمام معتمدة"],
      modules: [],
    };
    setCourses([...content.courses, item]);
    showNotice("تمت إضافة دورة جديدة.");
  };

  const handleAddService = () => {
    const item: TrainingTrackItem = {
      id: `service-${Date.now()}`,
      title: "اسم الخدمة الجديدة",
      icon: "Megaphone",
      tagline: "وصف مختصر للخدمة",
      summary: "اشرح نطاق العمل وكيف تساعد هذه الخدمة العميل في تحقيق أهدافه.",
      outcomes: ["تحليل الوضع الحالي ووضع خطة واضحة", "تنفيذ ومتابعة دورية للنتائج"],
      targetAudience: "أصحاب المشاريع والمتاجر والشركات",
    };
    setServices([...content.services, item]);
    showNotice("تمت إضافة خدمة جديدة.");
  };

  const handleAddMedia = () => {
    const item: MediaFeatureItem = {
      id: `media-${Date.now()}`,
      outlet: "قناة أو إذاعة",
      program: "اسم البرنامج",
      topic: "عنوان اللقاء الإعلامي",
      badge: "لقاء تلفزيوني",
      image: "/images/ahmed-alshawa-coaching.jpg",
      summary: "ملخص مختصر لأبرز المحاور التي تمت مناقشتها في اللقاء.",
    };
    setMediaFeatures([...(content.mediaFeatures || []), item]);
    showNotice("تمت إضافة ظهور إعلامي جديد.");
  };

  const handleAddCustomBlock = () => {
    const item: CustomBlockItem = {
      id: `block-${Date.now()}`,
      badge: "إعلان خاص",
      title: "عنوان القسم الجديد",
      description: "اكتب النص الذي ترغب في عرضه للزوار في الصفحة الرئيسية.",
      ctaLabel: "تواصل الآن",
      ctaHref: "/#booking",
    };
    setCustomBlocks([...(content.customBlocks || []), item]);
    showNotice("تمت إضافة قسم جديد.");
  };

  const handleAddStat = () => {
    const item: SiteStatItem = {
      id: `stat-${Date.now()}`,
      label: "عنوان المؤشر",
      sublabel: "وصف قصير",
      value: 100,
      prefix: "+",
      suffix: "",
      decimals: 0,
    };
    setStats([...(content.stats || []), item]);
  };

  const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "announcements", label: `الإعلانات (${(content.announcements || []).length})`, icon: Megaphone },
    { key: "hero", label: "الواجهة والنبذة والأرقام", icon: Layout },
    { key: "contact", label: "التواصل والحسابات", icon: Phone },
    { key: "books", label: `الكتب (${content.books.length})`, icon: BookOpen },
    { key: "courses", label: `الدورات (${content.courses.length})`, icon: GraduationCap },
    { key: "services", label: `الخدمات (${content.services.length})`, icon: Briefcase },
    { key: "consultations", label: "الاستشارات والمواعيد", icon: Calendar },
    { key: "media", label: `الظهور الإعلامي (${(content.mediaFeatures || []).length})`, icon: Tv },
    { key: "settings", label: "أقسام الموقع والإعدادات", icon: SlidersHorizontal },
  ];

  const formattedLastSave = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="flex-1 flex flex-col min-h-screen font-ibm text-right" dir="rtl">
      <AdminHeader
        title="تعديلات الموقع وإدارة المحتوى"
        subtitle="تحكم كامل وسهل بكل نص وصورة وسعر وقسم وإعداد في المنصة"
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto w-full">
        {/* Top Action Toolbar */}
        <div className="rounded-2xl bg-brand-dark-900 border border-white/[0.08] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F2EB] flex-wrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  isCloudSynced ? "bg-brand-emerald-400" : "bg-brand-amber-400"
                }`}
              />
              <span>
                {isCloudSynced
                  ? "الحفظ السحابي متصل — التعديلات تظهر لجميع الزوار"
                  : "حفظ محلي على هذا الجهاز — اضغط «نسخة احتياطية» للحفظ الدائم أو اربط Supabase"}
              </span>
              {hasUnsavedChanges && (
                <span className="px-2 py-0.5 rounded-full bg-brand-amber-500/20 border border-brand-amber-500/40 text-brand-amber-300 text-[10px]">
                  تعديلات بانتظار النشر
                </span>
              )}
            </div>
            {formattedLastSave && (
              <p className="text-[11px] text-stone-400">آخر تحديث: {formattedLastSave}</p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePublishAll}
              disabled={isSavingCloud}
              className="px-4 py-2 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-alexandria font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingCloud ? "جاري الحفظ..." : "حفظ ونشر التعديلات"}</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-brand-emerald-400" />
              <span>نسخة احتياطية</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-brand-amber-400" />
              <span>استيراد</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
            />

            <Link
              href="/"
              target="_blank"
              className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>معاينة</span>
            </Link>

            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    resetToDefaults();
                    setConfirmReset(false);
                    showNotice("تمت استعادة الإعدادات الافتراضية.");
                  }}
                  className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors"
                >
                  تأكيد الاستعادة
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 rounded-xl bg-white/10 text-stone-200 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>الافتراضي</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Toast */}
        {notice && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2 border ${
              notice.type === "error"
                ? "bg-red-500/10 border-red-500/30 text-red-300"
                : "bg-brand-emerald-500/15 border-brand-emerald-500/30 text-brand-emerald-200"
            }`}
          >
            {notice.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* 9 Clear Plain-Arabic Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors shrink-0 border ${
                  active
                    ? "bg-brand-amber-500 text-[#070909] border-brand-amber-400"
                    : "bg-brand-dark-900 text-stone-300 border-white/[0.08] hover:text-white hover:bg-brand-dark-850"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Announcements */}
        {activeTab === "announcements" && (
          <div className="space-y-4">
            <TabHint text="أي إعلان أو اجتماع تفعّله هنا يظهر مباشرة أعلى الصفحة الرئيسية للزوار." />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddAnnouncement}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة إعلان جديد</span>
              </button>
            </div>

            {(content.announcements || []).length === 0 ? (
              <div className={`${CARD_CLASS} text-center py-10 text-xs text-stone-400`}>
                لا توجد إعلانات حالياً. اضغط «إضافة إعلان جديد» لنشر لقاء أو تنويه.
              </div>
            ) : (
              (content.announcements || []).map((ann, idx) => (
                <div key={ann.id} className={CARD_CLASS}>
                  <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/[0.07] pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-brand-amber-300">
                        إعلان #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, isActive: !ann.isActive };
                          setAnnouncements(updated);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border ${
                          ann.isActive
                            ? "bg-brand-emerald-500/15 border-brand-emerald-500/35 text-brand-emerald-300"
                            : "bg-white/5 border-white/10 text-stone-400"
                        }`}
                      >
                        {ann.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{ann.isActive ? "ظاهر" : "مخفي"}</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAnnouncements(content.announcements.filter((x) => x.id !== ann.id))}
                      className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>نوع الإعلان</label>
                      <select
                        value={ann.type}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, type: e.target.value as AnnouncementItem["type"] };
                          setAnnouncements(updated);
                        }}
                        className={INPUT_CLASS}
                      >
                        {(Object.keys(TYPE_LABELS) as AnnouncementItem["type"][]).map((k) => (
                          <option key={k} value={k}>
                            {TYPE_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className={LABEL_CLASS}>عنوان الإعلان</label>
                      <input
                        className={INPUT_CLASS}
                        value={ann.title}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, title: e.target.value };
                          setAnnouncements(updated);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>اليوم / التاريخ</label>
                      <input
                        className={INPUT_CLASS}
                        value={ann.dateLabel}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, dateLabel: e.target.value };
                          setAnnouncements(updated);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>الوقت</label>
                      <input
                        className={INPUT_CLASS}
                        value={ann.timeLabel}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, timeLabel: e.target.value };
                          setAnnouncements(updated);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>المكان / المنصة</label>
                      <input
                        className={INPUT_CLASS}
                        value={ann.locationLabel}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, locationLabel: e.target.value };
                          setAnnouncements(updated);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                      <label className={LABEL_CLASS}>تفاصيل الإعلان</label>
                      <textarea
                        rows={2}
                        className={INPUT_CLASS}
                        value={ann.details}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, details: e.target.value };
                          setAnnouncements(updated);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>نص الزر</label>
                      <input
                        className={INPUT_CLASS}
                        value={ann.ctaLabel}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, ctaLabel: e.target.value };
                          setAnnouncements(updated);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className={LABEL_CLASS}>رابط الزر</label>
                      <input
                        className={INPUT_CLASS}
                        dir="ltr"
                        value={ann.ctaHref}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, ctaHref: e.target.value };
                          setAnnouncements(updated);
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: Hero, Brand, About & Stats */}
        {activeTab === "hero" && (
          <div className="space-y-5">
            <TabHint text="تحكم باسم العلامة، العنوان الرئيسي، الصور، نبذة المستشار، والأرقام المعروضة أسفل الواجهة." />

            <div className={CARD_CLASS}>
              <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                الهوية والواجهة الرئيسية
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>اسم العلامة (أعلى الموقع والفوتر)</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.settings.brandName}
                    onChange={(e) => updateSettings({ brandName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>المسمى الوظيفي</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.settings.brandTitle}
                    onChange={(e) => updateSettings({ brandTitle: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>شارة الاعتماد</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.settings.brandBadge}
                    onChange={(e) => updateSettings({ brandBadge: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className={LABEL_CLASS}>السطر الأول من العنوان الرئيسي</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.hero.headlineLine1}
                    onChange={(e) => updateHero({ headlineLine1: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>العبارة التسويقية (الشعار)</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.hero.slogan}
                    onChange={(e) => updateHero({ slogan: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-3">
                  <label className={LABEL_CLASS}>السطر الذهبي من العنوان الرئيسي</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.hero.headlineLine2}
                    onChange={(e) => updateHero({ headlineLine2: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-3">
                  <label className={LABEL_CLASS}>الوصف الرئيسي أسفل العنوان</label>
                  <textarea
                    rows={3}
                    className={INPUT_CLASS}
                    value={content.hero.subheadline}
                    onChange={(e) => updateHero({ subheadline: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-3">
                  <label className={LABEL_CLASS}>نص الاعتماد الرسمي</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.hero.accreditation}
                    onChange={(e) => updateHero({ accreditation: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-3">
                  <label className={LABEL_CLASS}>نبذة المستشار (قسم «عن المستشار»)</label>
                  <textarea
                    rows={4}
                    className={INPUT_CLASS}
                    value={content.hero.aboutBio}
                    onChange={(e) => updateHero({ aboutBio: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/[0.07]">
                <div className="space-y-2">
                  <label className={LABEL_CLASS}>صورة الواجهة الرئيسية</label>
                  <select
                    className={INPUT_CLASS}
                    value={content.settings.heroImage}
                    onChange={(e) => updateSettings({ heroImage: e.target.value })}
                  >
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <img
                    src={getAssetPath(content.settings.heroImage)}
                    alt="معاينة صورة الواجهة"
                    className="w-28 h-28 rounded-xl object-cover border border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <label className={LABEL_CLASS}>صورة قسم «عن المستشار»</label>
                  <select
                    className={INPUT_CLASS}
                    value={content.settings.aboutImage}
                    onChange={(e) => updateSettings({ aboutImage: e.target.value })}
                  >
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <img
                    src={getAssetPath(content.settings.aboutImage)}
                    alt="معاينة صورة النبذة"
                    className="w-28 h-28 rounded-xl object-cover border border-white/10"
                  />
                </div>
              </div>
            </div>

            {/* Editable Stats */}
            <div className={CARD_CLASS}>
              <div className="flex items-center justify-between">
                <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                  أرقام الإنجازات الرئيسية (أسفل الواجهة)
                </h3>
                <button
                  type="button"
                  onClick={handleAddStat}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-brand-amber-300 border border-white/10 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة رقم</span>
                </button>
              </div>
              <div className="space-y-3">
                {(content.stats || []).map((st, idx) => (
                  <div
                    key={st.id}
                    className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 p-3 rounded-xl bg-brand-dark-950 border border-white/[0.06]"
                  >
                    <input
                      className={INPUT_CLASS}
                      placeholder="الرقم"
                      type="number"
                      step="any"
                      value={st.value}
                      onChange={(e) => {
                        const next = [...content.stats];
                        next[idx] = { ...st, value: Number(e.target.value) || 0 };
                        setStats(next);
                      }}
                    />
                    <input
                      className={INPUT_CLASS}
                      placeholder="بادئة (+)"
                      value={st.prefix}
                      onChange={(e) => {
                        const next = [...content.stats];
                        next[idx] = { ...st, prefix: e.target.value };
                        setStats(next);
                      }}
                    />
                    <input
                      className={INPUT_CLASS}
                      placeholder="لاحقة (%)"
                      value={st.suffix}
                      onChange={(e) => {
                        const next = [...content.stats];
                        next[idx] = { ...st, suffix: e.target.value };
                        setStats(next);
                      }}
                    />
                    <input
                      className={`${INPUT_CLASS} sm:col-span-1`}
                      placeholder="العنوان"
                      value={st.label}
                      onChange={(e) => {
                        const next = [...content.stats];
                        next[idx] = { ...st, label: e.target.value };
                        setStats(next);
                      }}
                    />
                    <input
                      className={`${INPUT_CLASS} col-span-2 sm:col-span-1`}
                      placeholder="وصف قصير"
                      value={st.sublabel}
                      onChange={(e) => {
                        const next = [...content.stats];
                        next[idx] = { ...st, sublabel: e.target.value };
                        setStats(next);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setStats(content.stats.filter((x) => x.id !== st.id))}
                      className="px-3 py-2 rounded-xl bg-red-500/10 text-red-400 text-xs font-semibold flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Contact & Social Links */}
        {activeTab === "contact" && (
          <div className="space-y-5">
            <TabHint text="تُحدَّث هذه البيانات تلقائياً في أسفل الموقع، أزرار الواتساب، الطلبات، والحجوزات. اترك أي حساب تواصل فارغاً لإخفاء زره." />

            <div className={CARD_CLASS}>
              <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                معلومات التواصل والمقر
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>رقم الجوال للعرض</label>
                  <input
                    className={INPUT_CLASS}
                    dir="ltr"
                    value={content.hero.phone}
                    onChange={(e) => updateHero({ phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>رقم الواتساب (دولي بدون +)</label>
                  <input
                    className={INPUT_CLASS}
                    dir="ltr"
                    value={content.hero.whatsappNumber}
                    onChange={(e) => updateHero({ whatsappNumber: e.target.value.replace(/\D/g, "") })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>البريد الإلكتروني</label>
                  <input
                    className={INPUT_CLASS}
                    dir="ltr"
                    value={content.hero.email}
                    onChange={(e) => updateHero({ email: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>المدينة / العنوان</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.hero.location}
                    onChange={(e) => updateHero({ location: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className={LABEL_CLASS}>أوقات العمل المتاحة</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.settings.workingHours}
                    onChange={(e) => updateSettings({ workingHours: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className={LABEL_CLASS}>وصف المنصة في أسفل الصفحة</label>
                  <textarea
                    rows={2}
                    className={INPUT_CLASS}
                    value={content.settings.footerDescription}
                    onChange={(e) => updateSettings({ footerDescription: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className={CARD_CLASS}>
              <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                روابط حسابات التواصل الاجتماعي
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    ["instagram", "إنستغرام (Instagram)"],
                    ["threads", "ثريدز (Threads)"],
                    ["snapchat", "سناب شات (Snapchat)"],
                    ["twitter", "إكس / تويتر (X)"],
                    ["tiktok", "تيك توك (TikTok)"],
                    ["youtube", "يوتيوب (YouTube)"],
                    ["linkedin", "لينكدإن (LinkedIn)"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="space-y-1.5">
                    <label className={LABEL_CLASS}>{label}</label>
                    <input
                      className={INPUT_CLASS}
                      dir="ltr"
                      placeholder="https://..."
                      value={content.socials[key] || ""}
                      onChange={(e) => updateSocials({ [key]: e.target.value })}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Books */}
        {activeTab === "books" && (
          <div className="space-y-4">
            <TabHint text="أضف أو عدّل الكتب وأسعارها وصور أغلفة الكتب والمزايا الظاهرة في المتجر." />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddBook}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة كتاب جديد</span>
              </button>
            </div>

            {content.books.map((book, idx) => (
              <div key={book.id} className={CARD_CLASS}>
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                  <span className="text-xs font-bold text-brand-amber-300">كتاب: {book.title}</span>
                  <button
                    type="button"
                    onClick={() => setBooks(content.books.filter((b) => b.id !== book.id))}
                    className="text-xs text-red-400 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5 lg:col-span-2">
                    <label className={LABEL_CLASS}>عنوان الكتاب</label>
                    <input
                      className={INPUT_CLASS}
                      value={book.title}
                      onChange={(e) => {
                        const next = [...content.books];
                        next[idx] = { ...book, title: e.target.value };
                        setBooks(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>السعر (ر.س)</label>
                    <input
                      type="number"
                      className={INPUT_CLASS}
                      value={book.price}
                      onChange={(e) => {
                        const next = [...content.books];
                        const price = Math.max(0, Number(e.target.value) || 0);
                        next[idx] = { ...book, price, originalPrice: price };
                        setBooks(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5 lg:col-span-2">
                    <label className={LABEL_CLASS}>وصف مختصر</label>
                    <input
                      className={INPUT_CLASS}
                      value={book.subtitle}
                      onChange={(e) => {
                        const next = [...content.books];
                        next[idx] = { ...book, subtitle: e.target.value };
                        setBooks(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>صورة الغلاف</label>
                    <select
                      className={INPUT_CLASS}
                      value={book.coverImage}
                      onChange={(e) => {
                        const next = [...content.books];
                        next[idx] = { ...book, coverImage: e.target.value };
                        setBooks(next);
                      }}
                    >
                      {IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 lg:col-span-3">
                    <label className={LABEL_CLASS}>نبذة عن الكتاب</label>
                    <textarea
                      rows={2}
                      className={INPUT_CLASS}
                      value={book.description}
                      onChange={(e) => {
                        const next = [...content.books];
                        next[idx] = { ...book, description: e.target.value };
                        setBooks(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5 lg:col-span-3">
                    <label className={LABEL_CLASS}>المزايا (سطر لكل ميزة)</label>
                    <textarea
                      rows={3}
                      className={INPUT_CLASS}
                      value={(book.features || []).join("\n")}
                      onChange={(e) => {
                        const next = [...content.books];
                        next[idx] = {
                          ...book,
                          features: e.target.value
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setBooks(next);
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: Courses */}
        {activeTab === "courses" && (
          <div className="space-y-4">
            <TabHint text="أضف أو عدّل الدورات التدريبية، الأسعار، المدة، المحاور، وصور البطاقات." />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddCourse}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة دورة جديدة</span>
              </button>
            </div>

            {content.courses.map((course, idx) => (
              <div key={course.id} className={CARD_CLASS}>
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                  <span className="text-xs font-bold text-brand-amber-300">دورة: {course.title}</span>
                  <button
                    type="button"
                    onClick={() => setCourses(content.courses.filter((c) => c.id !== course.id))}
                    className="text-xs text-red-400 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5 lg:col-span-2">
                    <label className={LABEL_CLASS}>اسم الدورة</label>
                    <input
                      className={INPUT_CLASS}
                      value={course.title}
                      onChange={(e) => {
                        const next = [...content.courses];
                        next[idx] = { ...course, title: e.target.value };
                        setCourses(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>السعر (ر.س)</label>
                    <input
                      type="number"
                      className={INPUT_CLASS}
                      value={course.price}
                      onChange={(e) => {
                        const next = [...content.courses];
                        const price = Math.max(0, Number(e.target.value) || 0);
                        next[idx] = { ...course, price, originalPrice: price };
                        setCourses(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>عدد الساعات</label>
                    <input
                      type="number"
                      className={INPUT_CLASS}
                      value={course.durationHours}
                      onChange={(e) => {
                        const next = [...content.courses];
                        next[idx] = { ...course, durationHours: Number(e.target.value) || 1 };
                        setCourses(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>المستوى</label>
                    <input
                      className={INPUT_CLASS}
                      value={course.level}
                      onChange={(e) => {
                        const next = [...content.courses];
                        next[idx] = { ...course, level: e.target.value };
                        setCourses(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>صورة الدورة</label>
                    <select
                      className={INPUT_CLASS}
                      value={course.thumbnail}
                      onChange={(e) => {
                        const next = [...content.courses];
                        next[idx] = { ...course, thumbnail: e.target.value };
                        setCourses(next);
                      }}
                    >
                      {IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 lg:col-span-3">
                    <label className={LABEL_CLASS}>وصف الدورة</label>
                    <textarea
                      rows={2}
                      className={INPUT_CLASS}
                      value={course.description}
                      onChange={(e) => {
                        const next = [...content.courses];
                        next[idx] = { ...course, description: e.target.value };
                        setCourses(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5 lg:col-span-3">
                    <label className={LABEL_CLASS}>ماذا سيتعلم المتدرب (سطر لكل نقطة)</label>
                    <textarea
                      rows={3}
                      className={INPUT_CLASS}
                      value={(course.whatYouWillLearn || []).join("\n")}
                      onChange={(e) => {
                        const next = [...content.courses];
                        next[idx] = {
                          ...course,
                          whatYouWillLearn: e.target.value
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setCourses(next);
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 6: Services */}
        {activeTab === "services" && (
          <div className="space-y-4">
            <TabHint text="أدر الخدمات التسويقية الظاهرة في الصفحة الرئيسية وأضف أو عدّل نقاط كل خدمة." />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddService}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة خدمة جديدة</span>
              </button>
            </div>

            {content.services.map((srv, idx) => (
              <div key={srv.id} className={CARD_CLASS}>
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                  <span className="text-xs font-bold text-brand-amber-300">خدمة: {srv.title}</span>
                  <button
                    type="button"
                    onClick={() => setServices(content.services.filter((s) => s.id !== srv.id))}
                    className="text-xs text-red-400 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>عنوان الخدمة</label>
                    <input
                      className={INPUT_CLASS}
                      value={srv.title}
                      onChange={(e) => {
                        const next = [...content.services];
                        next[idx] = { ...srv, title: e.target.value };
                        setServices(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>الأيقونة</label>
                    <select
                      className={INPUT_CLASS}
                      value={srv.icon}
                      onChange={(e) => {
                        const next = [...content.services];
                        next[idx] = { ...srv, icon: e.target.value };
                        setServices(next);
                      }}
                    >
                      {SERVICE_ICONS.map((ic) => (
                        <option key={ic.value} value={ic.value}>
                          {ic.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className={LABEL_CLASS}>وصف الخدمة</label>
                    <textarea
                      rows={2}
                      className={INPUT_CLASS}
                      value={srv.summary}
                      onChange={(e) => {
                        const next = [...content.services];
                        next[idx] = { ...srv, summary: e.target.value };
                        setServices(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className={LABEL_CLASS}>النتائج والمخرجات (سطر لكل نقطة)</label>
                    <textarea
                      rows={3}
                      className={INPUT_CLASS}
                      value={(srv.outcomes || []).join("\n")}
                      onChange={(e) => {
                        const next = [...content.services];
                        next[idx] = {
                          ...srv,
                          outcomes: e.target.value
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setServices(next);
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 7: Consultations Pricing & Slots */}
        {activeTab === "consultations" && (
          <div className="space-y-5">
            <TabHint text="عدّل سعر الجلسة الأساسية، سعر الساعة الإضافية، الأوقات المتاحة لجدة و Zoom، أو أوقف استقبال الحجوزات مؤقتاً." />

            <div className={CARD_CLASS}>
              <div className="flex items-center justify-between gap-3 flex-wrap border-b border-white/[0.07] pb-4">
                <div>
                  <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                    حالة استقبال الحجوزات
                  </h3>
                  <p className="text-[11px] text-stone-400">
                    عند الإيقاف يظهر للزوار زر التواصل عبر الواتساب لتنسيق موعد
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateSettings({ bookingEnabled: !content.settings.bookingEnabled })}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    content.settings.bookingEnabled
                      ? "bg-brand-emerald-500/20 border-brand-emerald-500/40 text-brand-emerald-300"
                      : "bg-red-500/15 border-red-500/35 text-red-300"
                  }`}
                >
                  {content.settings.bookingEnabled ? "مفتوح لاستقبال الحجوزات" : "متوقف مؤقتاً"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>سعر الجلسة الأساسية (ر.س)</label>
                  <input
                    type="number"
                    className={INPUT_CLASS}
                    value={content.consultationPricing.basePrice}
                    onChange={(e) =>
                      updateConsultationPricing({ basePrice: Math.max(0, Number(e.target.value) || 0) })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>سعر الساعة الإضافية (ر.س)</label>
                  <input
                    type="number"
                    className={INPUT_CLASS}
                    value={content.consultationPricing.extraHourPrice}
                    onChange={(e) =>
                      updateConsultationPricing({
                        extraHourPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>مدة الجلسة الأساسية</label>
                  <input
                    className={INPUT_CLASS}
                    value={content.consultationPricing.baseDurationLabel}
                    onChange={(e) => updateConsultationPricing({ baseDurationLabel: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-3">
                  <label className={LABEL_CLASS}>أوقات الجلسات الحضورية في جدة (سطر لكل وقت)</label>
                  <textarea
                    rows={4}
                    className={INPUT_CLASS}
                    value={(content.consultationPricing.inPersonSlots || []).join("\n")}
                    onChange={(e) =>
                      updateConsultationPricing({
                        inPersonSlots: e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-3">
                  <label className={LABEL_CLASS}>أوقات الجلسات عن بُعد عبر Zoom (سطر لكل وقت)</label>
                  <textarea
                    rows={4}
                    className={INPUT_CLASS}
                    value={(content.consultationPricing.onlineSlots || []).join("\n")}
                    onChange={(e) =>
                      updateConsultationPricing({
                        onlineSlots: e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: Media Features */}
        {activeTab === "media" && (
          <div className="space-y-4">
            <TabHint text="أدر بطاقات الظهور الإعلامي واللقاءات التلفزيونية والإذاعية المعروضة في قسم «الإعلام»." />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddMedia}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة لقاء إعلامي</span>
              </button>
            </div>

            {(content.mediaFeatures || []).map((item, idx) => (
              <div key={item.id} className={CARD_CLASS}>
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                  <span className="text-xs font-bold text-brand-amber-300">
                    {item.outlet} — {item.program}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMediaFeatures(content.mediaFeatures.filter((m) => m.id !== item.id))
                    }
                    className="text-xs text-red-400 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>الجهة الإعلامية</label>
                    <input
                      className={INPUT_CLASS}
                      value={item.outlet}
                      onChange={(e) => {
                        const next = [...content.mediaFeatures];
                        next[idx] = { ...item, outlet: e.target.value };
                        setMediaFeatures(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>البرنامج</label>
                    <input
                      className={INPUT_CLASS}
                      value={item.program}
                      onChange={(e) => {
                        const next = [...content.mediaFeatures];
                        next[idx] = { ...item, program: e.target.value };
                        setMediaFeatures(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>الصورة</label>
                    <select
                      className={INPUT_CLASS}
                      value={item.image}
                      onChange={(e) => {
                        const next = [...content.mediaFeatures];
                        next[idx] = { ...item, image: e.target.value };
                        setMediaFeatures(next);
                      }}
                    >
                      {IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 lg:col-span-2">
                    <label className={LABEL_CLASS}>عنوان الحلقة / الموضوع</label>
                    <input
                      className={INPUT_CLASS}
                      value={item.topic}
                      onChange={(e) => {
                        const next = [...content.mediaFeatures];
                        next[idx] = { ...item, topic: e.target.value };
                        setMediaFeatures(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>التصنيف</label>
                    <input
                      className={INPUT_CLASS}
                      value={item.badge}
                      onChange={(e) => {
                        const next = [...content.mediaFeatures];
                        next[idx] = { ...item, badge: e.target.value };
                        setMediaFeatures(next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5 lg:col-span-3">
                    <label className={LABEL_CLASS}>ملخص اللقاء</label>
                    <textarea
                      rows={2}
                      className={INPUT_CLASS}
                      value={item.summary}
                      onChange={(e) => {
                        const next = [...content.mediaFeatures];
                        next[idx] = { ...item, summary: e.target.value };
                        setMediaFeatures(next);
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 9: Sections Visibility, Custom Blocks, Pause Mode & Security */}
        {activeTab === "settings" && (
          <div className="space-y-5">
            <TabHint text="أظهر أو أخفِ أي قسم في الصفحة الرئيسية بضغطة واحدة، أضف أقساماً خاصة، أو غيّر كلمة مرور لوحة التحكم." />

            {/* Visibility Toggles */}
            <div className={CARD_CLASS}>
              <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                إظهار وإخفاء أقسام الصفحة الرئيسية
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {SECTION_TOGGLES.map((sec) => {
                  const isOn = content.settings.visibleSections[sec.key] !== false;
                  return (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => updateVisibleSections({ [sec.key]: !isOn })}
                      className={`p-4 rounded-xl border text-right flex items-center justify-between gap-3 transition-colors ${
                        isOn
                          ? "bg-brand-emerald-950/50 border-brand-emerald-500/35"
                          : "bg-brand-dark-950 border-white/[0.08] opacity-75"
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-xs font-bold text-[#F5F2EB] block">{sec.label}</span>
                        <span className="text-[11px] text-stone-400 block">{sec.desc}</span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                          isOn
                            ? "bg-brand-emerald-500/20 text-brand-emerald-300"
                            : "bg-white/10 text-stone-400"
                        }`}
                      >
                        {isOn ? "ظاهر" : "مخفي"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Temporary Pause Notice */}
            <div className={CARD_CLASS}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                    إيقاف مؤقت لاستقبال الطلبات (شريط تنبيه أعلى الموقع)
                  </h3>
                  <p className="text-[11px] text-stone-400">
                    مفيد عند الإجازات أو الجرد أو تحديث الأسعار
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateSettings({ sitePaused: !content.settings.sitePaused })}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                    content.settings.sitePaused
                      ? "bg-brand-amber-500 text-[#070909] border-brand-amber-400"
                      : "bg-white/5 text-stone-300 border-white/10"
                  }`}
                >
                  {content.settings.sitePaused ? "مفعّل (الطلبات موقوفة)" : "غير مفعّل"}
                </button>
              </div>
              <input
                className={INPUT_CLASS}
                placeholder="مثال: نستقبل طلباتكم مجدداً يوم الأحد القادم — للاستفسار تواصلوا عبر الواتساب"
                value={content.settings.pauseBannerText}
                onChange={(e) => updateSettings({ pauseBannerText: e.target.value })}
              />
            </div>

            {/* Custom Blocks */}
            <div className={CARD_CLASS}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                  أقسام إضافية مخصصة ({(content.customBlocks || []).length})
                </h3>
                <button
                  type="button"
                  onClick={handleAddCustomBlock}
                  className="px-3 py-1.5 rounded-lg bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة قسم</span>
                </button>
              </div>
              {(content.customBlocks || []).length === 0 ? (
                <p className="text-xs text-stone-400">لا توجد أقسام مخصصة حالياً.</p>
              ) : (
                content.customBlocks.map((block, idx) => (
                  <div
                    key={block.id}
                    className="p-4 rounded-xl bg-brand-dark-950 border border-white/[0.06] space-y-3"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-brand-amber-300">قسم #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomBlocks(content.customBlocks.filter((b) => b.id !== block.id))
                        }
                        className="text-xs text-red-400 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        className={INPUT_CLASS}
                        placeholder="الشارة"
                        value={block.badge}
                        onChange={(e) => {
                          const next = [...content.customBlocks];
                          next[idx] = { ...block, badge: e.target.value };
                          setCustomBlocks(next);
                        }}
                      />
                      <input
                        className={INPUT_CLASS}
                        placeholder="العنوان"
                        value={block.title}
                        onChange={(e) => {
                          const next = [...content.customBlocks];
                          next[idx] = { ...block, title: e.target.value };
                          setCustomBlocks(next);
                        }}
                      />
                      <textarea
                        rows={2}
                        className={`${INPUT_CLASS} sm:col-span-2`}
                        placeholder="النص"
                        value={block.description}
                        onChange={(e) => {
                          const next = [...content.customBlocks];
                          next[idx] = { ...block, description: e.target.value };
                          setCustomBlocks(next);
                        }}
                      />
                      <input
                        className={INPUT_CLASS}
                        placeholder="نص الزر"
                        value={block.ctaLabel}
                        onChange={(e) => {
                          const next = [...content.customBlocks];
                          next[idx] = { ...block, ctaLabel: e.target.value };
                          setCustomBlocks(next);
                        }}
                      />
                      <input
                        className={INPUT_CLASS}
                        dir="ltr"
                        placeholder="الرابط (مثل /#booking)"
                        value={block.ctaHref}
                        onChange={(e) => {
                          const next = [...content.customBlocks];
                          next[idx] = { ...block, ctaHref: e.target.value };
                          setCustomBlocks(next);
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Security: Change Local Passphrase */}
            {!isCloudConnected && (
              <form onSubmit={handlePassphraseSubmit} className={CARD_CLASS}>
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-brand-amber-400" />
                  <h3 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                    تغيير كلمة مرور لوحة التحكم (المعاينة المحلية)
                  </h3>
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  {usingDefaultPassphrase
                    ? "أنت حالياً على كلمة مرور المعاينة الافتراضية. يُوصى بتعيين كلمة مرور قوية من 8 أحرف على الأقل — تُحفظ مشفّرة بخوارزمية PBKDF2-SHA256."
                    : "تم تعيين كلمة مرور خاصة بك ومحفوظة مشفّرة بخوارزمية PBKDF2-SHA256."}
                </p>
                {passMsg && (
                  <div
                    className={`p-3 rounded-xl text-xs font-semibold border ${
                      passMsg.type === "error"
                        ? "bg-red-500/10 border-red-500/30 text-red-300"
                        : "bg-brand-emerald-500/15 border-brand-emerald-500/30 text-brand-emerald-200"
                    }`}
                  >
                    {passMsg.text}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="password"
                    required
                    placeholder="كلمة المرور الحالية"
                    className={INPUT_CLASS}
                    value={currentPass}
                    onChange={(e) => setCurrentPass(e.target.value)}
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="كلمة المرور الجديدة (8+ أحرف)"
                    className={INPUT_CLASS}
                    value={nextPass}
                    onChange={(e) => setNextPass(e.target.value)}
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="تأكيد كلمة المرور الجديدة"
                    className={INPUT_CLASS}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs"
                >
                  تحديث كلمة المرور
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
