"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import {
  useSiteContent,
  CustomBlockItem,
  AnnouncementItem,
} from "@/context/SiteContentContext";
import { BookItem, CourseItem, TrainingTrackItem } from "@/data/mockData";
import { getAssetPath } from "@/lib/utils";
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
  Layers,
  AlertCircle,
  Eye,
  EyeOff,
  Phone,
  Image as ImageIcon,
} from "lucide-react";

type TabKey =
  | "announcements"
  | "hero"
  | "books"
  | "courses"
  | "services"
  | "consultations"
  | "custom";

const IMAGE_PRESETS = [
  { label: "غلاف الكتاب — استراتيجيات التسويق", value: "/images/book-marketing-strategies.jpg" },
  { label: "غلاف كتاب — سيكولوجية المبيعات", value: "/images/book-psychology-sales.jpg" },
  { label: "صورة دورة — التسويق الرقمي", value: "/images/course-digital-marketing.jpg" },
  { label: "صورة دورة — مهارات المبيعات", value: "/images/course-sales-mastery.jpg" },
  { label: "صورة المستشار — تدريب", value: "/images/ahmed-alshawa-coaching.jpg" },
  { label: "صورة المستشار — ورشة عمل", value: "/images/ahmed-alshawa-workshop.jpg" },
];

const SERVICE_ICONS = [
  { label: "مشاركة وتواصل اجتماعي", value: "Share2" },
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

const INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-xs sm:text-sm text-[#F5F2EB] placeholder:text-stone-500 focus:outline-none focus:border-brand-amber-500/60 transition-colors";

const LABEL_CLASS = "text-xs font-semibold text-stone-300 block";

const CARD_CLASS =
  "rounded-2xl bg-brand-dark-900 border border-white/[0.08] p-5 sm:p-6 space-y-5";

export default function AdminContentManagerPage() {
  const {
    content,
    isCloudSynced,
    lastSavedAt,
    updateHero,
    updateConsultationPricing,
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

  const [activeTab, setActiveTab] = useState<TabKey>("announcements");
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
          : "تم حفظ التعديلات محلياً وتطبيقها فوراً على المتصفح الحالي."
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
    showNotice("تم تحميل نسخة احتياطية من محتوى الموقع.");
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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

  const handleAddAnnouncement = () => {
    const newItem: AnnouncementItem = {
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
    setAnnouncements([newItem, ...(content.announcements || [])]);
    showNotice("تمت إضافة الإعلان الجديد.");
  };

  const handleAddBook = () => {
    const newBook: BookItem = {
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
      features: ["نسخة ورقية مطبوعة بجودة عالية", "توصيل سريع داخل جدة وشحن لكافة المدن"],
      samplePdfUrl: "#",
    };
    setBooks([...content.books, newBook]);
    showNotice("تمت إضافة كتاب جديد.");
  };

  const handleAddCourse = () => {
    const newCourse: CourseItem = {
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
    setCourses([...content.courses, newCourse]);
    showNotice("تمت إضافة دورة تدريبية جديدة.");
  };

  const handleAddService = () => {
    const newService: TrainingTrackItem = {
      id: `service-${Date.now()}`,
      title: "اسم الخدمة الجديدة",
      icon: "Megaphone",
      tagline: "وصف مختصر للخدمة",
      summary: "اشرح نطاق العمل وكيف تساعد هذه الخدمة العميل في تحقيق أهدافه.",
      outcomes: ["تحليل الوضع الحالي ووضع خطة واضحة", "تنفيذ ومتابعة دورية للنتائج"],
      targetAudience: "أصحاب المشاريع والمتاجر والشركات",
    };
    setServices([...content.services, newService]);
    showNotice("تمت إضافة خدمة جديدة.");
  };

  const handleAddCustomBlock = () => {
    const newBlock: CustomBlockItem = {
      id: `block-${Date.now()}`,
      badge: "إعلان خاص",
      title: "عنوان القسم الجديد",
      description: "اكتب النص الذي ترغب في عرضه للزوار في الصفحة الرئيسية.",
      ctaLabel: "تواصل الآن",
      ctaHref: "/#booking",
    };
    setCustomBlocks([...content.customBlocks, newBlock]);
    showNotice("تمت إضافة قسم جديد.");
  };

  const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "announcements", label: `الإعلانات (${(content.announcements || []).length})`, icon: Megaphone },
    { key: "hero", label: "الواجهة والتواصل", icon: Layout },
    { key: "books", label: `الكتب (${content.books.length})`, icon: BookOpen },
    { key: "courses", label: `الدورات (${content.courses.length})`, icon: GraduationCap },
    { key: "services", label: `الخدمات (${content.services.length})`, icon: Briefcase },
    { key: "consultations", label: "الاستشارات والأسعار", icon: Calendar },
    { key: "custom", label: `أقسام مضافة (${content.customBlocks.length})`, icon: Layers },
  ];

  const formattedLastSave = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="flex-1 flex flex-col min-h-screen font-ibm text-right" dir="rtl">
      <AdminHeader
        title="تعديلات الموقع وإدارة المحتوى"
        subtitle="تحكم كامل بالنصوص، الأسعار، بيانات التواصل، الكتب، الدورات، والإعلانات"
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto w-full">
        {/* Clean Control Toolbar */}
        <div className="rounded-2xl bg-brand-dark-900 border border-white/[0.08] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F2EB]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isCloudSynced ? "bg-brand-emerald-400" : "bg-brand-amber-400"
                }`}
              />
              <span>
                {isCloudSynced
                  ? "الحفظ السحابي متصل — التعديلات تظهر لجميع الزوار"
                  : "حفظ محلي على هذا الجهاز — يمكنك تنزيل نسخة احتياطية أو ربط Supabase للنشر العام"}
              </span>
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
              title="تنزيل نسخة احتياطية JSON"
            >
              <Download className="w-3.5 h-3.5 text-brand-emerald-400" />
              <span>نسخة احتياطية</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="استيراد نسخة احتياطية JSON"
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
                  className="px-2.5 py-2 rounded-xl bg-white/5 text-stone-300 text-xs transition-colors"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-red-500/15 text-stone-300 hover:text-red-300 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>الافتراضي</span>
              </button>
            )}
          </div>
        </div>

        {/* Inline Notice Banner */}
        {notice && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              notice.type === "success"
                ? "bg-brand-emerald-500/12 border-brand-emerald-500/30 text-brand-emerald-300"
                : "bg-red-500/12 border-red-500/30 text-red-300"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-brand-dark-800 text-brand-amber-300 border-brand-amber-500/45"
                    : "bg-brand-dark-900 text-stone-300 border-white/[0.08] hover:border-white/20"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB: ANNOUNCEMENTS */}
        {activeTab === "announcements" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                  الإعلانات واللقاءات القادمة
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  تظهر الإعلانات المنشورة أعلى الصفحة الرئيسية مباشرة للزوار.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddAnnouncement}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة إعلان جديد</span>
              </button>
            </div>

            {(content.announcements || []).length === 0 ? (
              <div className="p-10 rounded-2xl bg-brand-dark-900 border border-white/[0.08] text-center space-y-2">
                <p className="text-sm font-semibold text-stone-300">لا توجد إعلانات حالياً</p>
                <p className="text-xs text-stone-500">
                  يمكنك إضافة إعلان اجتماع أو لقاء مباشر أو دورة قادمة من الزر بالأعلى.
                </p>
              </div>
            ) : (
              (content.announcements || []).map((ann, idx) => (
                <div key={ann.id} className={CARD_CLASS}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-3.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-brand-amber-500/15 text-brand-amber-300 border border-brand-amber-500/30 text-[11px] font-bold shrink-0">
                        {TYPE_LABELS[ann.type]}
                      </span>
                      <span className="font-bold text-sm text-[#F5F2EB] truncate">
                        {ann.title || `إعلان #${idx + 1}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, isActive: !ann.isActive };
                          setAnnouncements(updated);
                          showNotice(ann.isActive ? "تم إخفاء الإعلان." : "تم نشر الإعلان.");
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                          ann.isActive
                            ? "bg-brand-emerald-500/15 text-brand-emerald-300 border-brand-emerald-500/35"
                            : "bg-white/5 text-stone-400 border-white/10"
                        }`}
                      >
                        {ann.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{ann.isActive ? "منشور" : "مخفي"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAnnouncements(content.announcements.filter((a) => a.id !== ann.id));
                          showNotice("تم حذف الإعلان.");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 text-xs font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                        <option value="MEETING">اجتماع قادم</option>
                        <option value="EVENT">لقاء مباشر</option>
                        <option value="COURSE">إعلان دورة</option>
                        <option value="NOTICE">تنويه هام</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <label className={LABEL_CLASS}>عنوان الإعلان</label>
                      <input
                        type="text"
                        value={ann.title}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, title: e.target.value };
                          setAnnouncements(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>التاريخ</label>
                      <input
                        type="text"
                        value={ann.dateLabel}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, dateLabel: e.target.value };
                          setAnnouncements(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>الوقت</label>
                      <input
                        type="text"
                        value={ann.timeLabel}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, timeLabel: e.target.value };
                          setAnnouncements(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>المكان أو المنصة</label>
                      <input
                        type="text"
                        value={ann.locationLabel}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, locationLabel: e.target.value };
                          setAnnouncements(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-3">
                      <label className={LABEL_CLASS}>التفاصيل</label>
                      <textarea
                        rows={2}
                        value={ann.details}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, details: e.target.value };
                          setAnnouncements(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>نص الزر</label>
                      <input
                        type="text"
                        value={ann.ctaLabel}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, ctaLabel: e.target.value };
                          setAnnouncements(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <label className={LABEL_CLASS}>رابط الزر</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={ann.ctaHref}
                        onChange={(e) => {
                          const updated = [...content.announcements];
                          updated[idx] = { ...ann, ctaHref: e.target.value };
                          setAnnouncements(updated);
                        }}
                        className={`${INPUT_CLASS} text-right font-mono`}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: HERO & CONTACT */}
        {activeTab === "hero" && (
          <div className="space-y-6">
            <div className={CARD_CLASS}>
              <div className="border-b border-white/[0.07] pb-3.5">
                <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                  نصوص الواجهة الرئيسية والنبذة التعريفية
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  تعديل العنوان الرئيسي، الوصف، الشعار، ونبذة المستشار.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>العنوان الرئيسي — السطر الأول</label>
                  <input
                    type="text"
                    value={content.hero.headlineLine1}
                    onChange={(e) => updateHero({ headlineLine1: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>العنوان الرئيسي — السطر الثاني</label>
                  <input
                    type="text"
                    value={content.hero.headlineLine2}
                    onChange={(e) => updateHero({ headlineLine2: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className={LABEL_CLASS}>النص التعريفي أسفل العنوان</label>
                  <textarea
                    rows={2}
                    value={content.hero.subheadline}
                    onChange={(e) => updateHero({ subheadline: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>عبارة الاعتماد الرسمي</label>
                  <input
                    type="text"
                    value={content.hero.accreditation}
                    onChange={(e) => updateHero({ accreditation: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>الشعار التعريفي</label>
                  <input
                    type="text"
                    value={content.hero.slogan}
                    onChange={(e) => updateHero({ slogan: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className={LABEL_CLASS}>نبذة قسم &quot;عن المستشار&quot;</label>
                  <textarea
                    rows={3}
                    value={content.hero.aboutBio}
                    onChange={(e) => updateHero({ aboutBio: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>

            <div className={CARD_CLASS}>
              <div className="border-b border-white/[0.07] pb-3.5 flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-amber-400" />
                <div>
                  <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                    بيانات التواصل والموقع
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5">
                    تنعكس هذه البيانات في التذييل وزر الواتساب وروابط التواصل مباشرة.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>رقم الجوال للعرض</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={content.hero.phone}
                    onChange={(e) => updateHero({ phone: e.target.value })}
                    className={`${INPUT_CLASS} text-right font-mono`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>رقم الواتساب الدولي (بدون + مثل 966555583379)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={content.hero.whatsappNumber}
                    onChange={(e) =>
                      updateHero({ whatsappNumber: e.target.value.replace(/[^\d]/g, "") })
                    }
                    className={`${INPUT_CLASS} text-right font-mono`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>البريد الإلكتروني</label>
                  <input
                    type="email"
                    dir="ltr"
                    value={content.hero.email}
                    onChange={(e) => updateHero({ email: e.target.value })}
                    className={`${INPUT_CLASS} text-right`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={LABEL_CLASS}>المدينة والموقع</label>
                  <input
                    type="text"
                    value={content.hero.location}
                    onChange={(e) => updateHero({ location: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: BOOKS */}
        {activeTab === "books" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">إدارة الكتب</h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  عدّل العنوان، السعر، عدد الصفحات، رقم ISBN، الغلاف، ومميزات كل كتاب.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddBook}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة كتاب</span>
              </button>
            </div>

            {content.books.map((book, idx) => (
              <div key={book.id} className={CARD_CLASS}>
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={getAssetPath(book.coverImage)}
                      alt={book.title}
                      className="w-10 h-14 rounded-lg object-cover border border-white/10 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-bold text-sm text-[#F5F2EB] block truncate">
                        {book.title}
                      </span>
                      <span className="text-xs text-brand-amber-300 font-semibold">
                        {book.price} ر.س • {book.pagesCount} صفحة
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBooks(content.books.filter((b) => b.id !== book.id));
                      showNotice("تم حذف الكتاب.");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 text-xs font-semibold flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className={LABEL_CLASS}>عنوان الكتاب</label>
                    <input
                      type="text"
                      value={book.title}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = { ...book, title: e.target.value };
                        setBooks(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>السعر (ر.س شامل الضريبة)</label>
                    <input
                      type="number"
                      min={0}
                      value={book.price}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = { ...book, price: Math.max(0, Number(e.target.value) || 0) };
                        setBooks(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className={LABEL_CLASS}>العنوان الفرعي</label>
                    <input
                      type="text"
                      value={book.subtitle}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = { ...book, subtitle: e.target.value };
                        setBooks(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>السعر قبل الخصم (اختياري)</label>
                    <input
                      type="number"
                      min={0}
                      value={book.originalPrice}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = { ...book, originalPrice: Math.max(0, Number(e.target.value) || 0) };
                        setBooks(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>عدد الصفحات</label>
                    <input
                      type="number"
                      min={1}
                      value={book.pagesCount}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = { ...book, pagesCount: Math.max(1, Number(e.target.value) || 1) };
                        setBooks(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>الرقم الدولي (ISBN)</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={book.isbn}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = { ...book, isbn: e.target.value };
                        setBooks(updated);
                      }}
                      className={`${INPUT_CLASS} text-right font-mono`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>اختيار صورة غلاف جاهزة</label>
                    <select
                      value={IMAGE_PRESETS.some((p) => p.value === book.coverImage) ? book.coverImage : ""}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        const updated = [...content.books];
                        updated[idx] = { ...book, coverImage: e.target.value };
                        setBooks(updated);
                      }}
                      className={INPUT_CLASS}
                    >
                      <option value="">مسار مخصص بالأسفل</option>
                      {IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5 md:col-span-3">
                    <label className={`${LABEL_CLASS} flex items-center gap-1.5`}>
                      <ImageIcon className="w-3.5 h-3.5 text-brand-amber-400" />
                      <span>رابط أو مسار صورة الغلاف</span>
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={book.coverImage}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = { ...book, coverImage: e.target.value };
                        setBooks(updated);
                      }}
                      className={`${INPUT_CLASS} text-right font-mono`}
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-3">
                    <label className={LABEL_CLASS}>وصف الكتاب</label>
                    <textarea
                      rows={2}
                      value={book.description}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = { ...book, description: e.target.value };
                        setBooks(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-3">
                    <label className={LABEL_CLASS}>مميزات الكتاب (سطر لكل ميزة)</label>
                    <textarea
                      rows={3}
                      value={(book.features || []).join("\n")}
                      onChange={(e) => {
                        const updated = [...content.books];
                        updated[idx] = {
                          ...book,
                          features: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean),
                        };
                        setBooks(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: COURSES */}
        {activeTab === "courses" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                  إدارة الدورات التدريبية
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  تعديل عناوين الدورات، أسعارها، مدتها، الصور، ومخرجات التعلم.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCourse}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة دورة</span>
              </button>
            </div>

            {content.courses.map((course, idx) => (
              <div key={course.id} className={CARD_CLASS}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={getAssetPath(course.thumbnail)}
                      alt={course.title}
                      className="w-16 h-11 rounded-lg object-cover border border-white/10 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-bold text-sm text-[#F5F2EB] block truncate">
                        {course.title}
                      </span>
                      <span className="text-xs text-brand-amber-300 font-semibold">
                        {course.price} ر.س • {course.durationHours} ساعات
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/courses/${course.id}`}
                      target="_blank"
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>معاينة</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setCourses(content.courses.filter((c) => c.id !== course.id));
                        showNotice("تم حذف الدورة.");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className={LABEL_CLASS}>اسم الدورة</label>
                    <input
                      type="text"
                      value={course.title}
                      onChange={(e) => {
                        const updated = [...content.courses];
                        updated[idx] = { ...course, title: e.target.value };
                        setCourses(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>السعر (ر.س)</label>
                    <input
                      type="number"
                      min={0}
                      value={course.price}
                      onChange={(e) => {
                        const updated = [...content.courses];
                        updated[idx] = { ...course, price: Math.max(0, Number(e.target.value) || 0) };
                        setCourses(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>عدد الساعات</label>
                    <input
                      type="number"
                      min={1}
                      value={course.durationHours}
                      onChange={(e) => {
                        const updated = [...content.courses];
                        updated[idx] = { ...course, durationHours: Math.max(1, Number(e.target.value) || 1) };
                        setCourses(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>شارة الدورة</label>
                    <input
                      type="text"
                      value={course.badge}
                      onChange={(e) => {
                        const updated = [...content.courses];
                        updated[idx] = { ...course, badge: e.target.value };
                        setCourses(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>السعر قبل الخصم</label>
                    <input
                      type="number"
                      min={0}
                      value={course.originalPrice}
                      onChange={(e) => {
                        const updated = [...content.courses];
                        updated[idx] = { ...course, originalPrice: Math.max(0, Number(e.target.value) || 0) };
                        setCourses(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className={LABEL_CLASS}>صورة الدورة</label>
                    <select
                      value={IMAGE_PRESETS.some((p) => p.value === course.thumbnail) ? course.thumbnail : ""}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        const updated = [...content.courses];
                        updated[idx] = { ...course, thumbnail: e.target.value };
                        setCourses(updated);
                      }}
                      className={INPUT_CLASS}
                    >
                      <option value="">مسار مخصص</option>
                      {IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 md:col-span-4">
                    <label className={LABEL_CLASS}>وصف الدورة</label>
                    <textarea
                      rows={2}
                      value={course.description}
                      onChange={(e) => {
                        const updated = [...content.courses];
                        updated[idx] = { ...course, description: e.target.value };
                        setCourses(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-4">
                    <label className={LABEL_CLASS}>ماذا سيتعلم المشترك؟ (سطر لكل نقطة)</label>
                    <textarea
                      rows={3}
                      value={(course.whatYouWillLearn || []).join("\n")}
                      onChange={(e) => {
                        const updated = [...content.courses];
                        updated[idx] = {
                          ...course,
                          whatYouWillLearn: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean),
                        };
                        setCourses(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: SERVICES */}
        {activeTab === "services" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                  إدارة الخدمات التسويقية
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  تخصيص كل خدمة ومخرجاتها والفئة المستهدفة.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddService}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة خدمة</span>
              </button>
            </div>

            {content.services.map((service, idx) => (
              <div key={service.id} className={CARD_CLASS}>
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
                  <span className="font-bold text-sm text-[#F5F2EB]">
                    {service.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setServices(content.services.filter((s) => s.id !== service.id));
                      showNotice("تم حذف الخدمة.");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>اسم الخدمة</label>
                    <input
                      type="text"
                      value={service.title}
                      onChange={(e) => {
                        const updated = [...content.services];
                        updated[idx] = { ...service, title: e.target.value };
                        setServices(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>العنوان الفرعي</label>
                    <input
                      type="text"
                      value={service.tagline}
                      onChange={(e) => {
                        const updated = [...content.services];
                        updated[idx] = { ...service, tagline: e.target.value };
                        setServices(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>الأيقونة</label>
                    <select
                      value={service.icon}
                      onChange={(e) => {
                        const updated = [...content.services];
                        updated[idx] = { ...service, icon: e.target.value };
                        setServices(updated);
                      }}
                      className={INPUT_CLASS}
                    >
                      {SERVICE_ICONS.map((ic) => (
                        <option key={ic.value} value={ic.value}>
                          {ic.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 md:col-span-3">
                    <label className={LABEL_CLASS}>وصف الخدمة</label>
                    <textarea
                      rows={2}
                      value={service.summary}
                      onChange={(e) => {
                        const updated = [...content.services];
                        updated[idx] = { ...service, summary: e.target.value };
                        setServices(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className={LABEL_CLASS}>المخرجات ونطاق العمل (سطر لكل بند)</label>
                    <textarea
                      rows={3}
                      value={(service.outcomes || []).join("\n")}
                      onChange={(e) => {
                        const updated = [...content.services];
                        updated[idx] = {
                          ...service,
                          outcomes: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean),
                        };
                        setServices(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={LABEL_CLASS}>الفئة المستهدفة</label>
                    <textarea
                      rows={3}
                      value={service.targetAudience}
                      onChange={(e) => {
                        const updated = [...content.services];
                        updated[idx] = { ...service, targetAudience: e.target.value };
                        setServices(updated);
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: CONSULTATIONS */}
        {activeTab === "consultations" && (
          <div className={CARD_CLASS}>
            <div className="border-b border-white/[0.07] pb-3.5">
              <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                تسعير الاستشارات
              </h3>
              <p className="text-xs text-stone-400 mt-0.5">
                تنعكس الأسعار مباشرة في قسم الحجز وفي الواجهة الرئيسية.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>السعر الأساسي (ر.س)</label>
                <input
                  type="number"
                  min={0}
                  value={content.consultationPricing.basePrice}
                  onChange={(e) =>
                    updateConsultationPricing({ basePrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>سعر الساعة الإضافية (ر.س)</label>
                <input
                  type="number"
                  min={0}
                  value={content.consultationPricing.extraHourPrice}
                  onChange={(e) =>
                    updateConsultationPricing({
                      extraHourPrice: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>وصف المدة الأساسية</label>
                <input
                  type="text"
                  value={content.consultationPricing.baseDurationLabel}
                  onChange={(e) =>
                    updateConsultationPricing({ baseDurationLabel: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB: CUSTOM SECTIONS */}
        {activeTab === "custom" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                  أقسام إضافية في الصفحة الرئيسية
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  أضف عروضاً خاصة أو تنويهات أو أقساماً مخصصة تظهر أسفل الصفحة.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCustomBlock}
                className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة قسم جديد</span>
              </button>
            </div>

            {content.customBlocks.length === 0 ? (
              <div className="p-10 rounded-2xl bg-brand-dark-900 border border-white/[0.08] text-center text-xs text-stone-400">
                لا توجد أقسام إضافية حالياً.
              </div>
            ) : (
              content.customBlocks.map((block, idx) => (
                <div key={block.id} className={CARD_CLASS}>
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
                    <span className="font-bold text-sm text-[#F5F2EB]">{block.title}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomBlocks(content.customBlocks.filter((b) => b.id !== block.id));
                        showNotice("تم حذف القسم.");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>الشارة العلوية</label>
                      <input
                        type="text"
                        value={block.badge}
                        onChange={(e) => {
                          const updated = [...content.customBlocks];
                          updated[idx] = { ...block, badge: e.target.value };
                          setCustomBlocks(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>العنوان</label>
                      <input
                        type="text"
                        value={block.title}
                        onChange={(e) => {
                          const updated = [...content.customBlocks];
                          updated[idx] = { ...block, title: e.target.value };
                          setCustomBlocks(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <label className={LABEL_CLASS}>النص</label>
                      <textarea
                        rows={2}
                        value={block.description}
                        onChange={(e) => {
                          const updated = [...content.customBlocks];
                          updated[idx] = { ...block, description: e.target.value };
                          setCustomBlocks(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>نص الزر</label>
                      <input
                        type="text"
                        value={block.ctaLabel}
                        onChange={(e) => {
                          const updated = [...content.customBlocks];
                          updated[idx] = { ...block, ctaLabel: e.target.value };
                          setCustomBlocks(updated);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={LABEL_CLASS}>رابط الزر</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={block.ctaHref}
                        onChange={(e) => {
                          const updated = [...content.customBlocks];
                          updated[idx] = { ...block, ctaHref: e.target.value };
                          setCustomBlocks(updated);
                        }}
                        className={`${INPUT_CLASS} text-right font-mono`}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
