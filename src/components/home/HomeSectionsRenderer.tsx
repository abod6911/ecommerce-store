"use client";

import React from "react";
import dynamic from "next/dynamic";
import HeroSection from "@/components/home/HeroSection";
import MediaMarquee from "@/components/home/MediaMarquee";
import BooksSection from "@/components/home/BooksSection";
import CoursesSection from "@/components/home/CoursesSection";
import AboutSection from "@/components/home/AboutSection";
import { useSiteContent, DEFAULT_VISIBLE_SECTIONS } from "@/context/SiteContentContext";

const TrainingTracks = dynamic(() => import("@/components/home/TrainingTracks"), {
  loading: () => <div className="min-h-[300px] bg-brand-dark-900 animate-pulse" />,
});

const BookingWidget = dynamic(() => import("@/components/home/BookingWidget"), {
  loading: () => <div className="min-h-[400px] bg-brand-dark-900 animate-pulse" />,
});

const MediaFeatures = dynamic(() => import("@/components/home/MediaFeatures"), {
  loading: () => <div className="min-h-[300px] bg-brand-dark-900 animate-pulse" />,
});

const CustomBlocksSection = dynamic(() => import("@/components/home/CustomBlocksSection"), {
  ssr: false,
});

const AnnouncementsSection = dynamic(() => import("@/components/home/AnnouncementsSection"), {
  ssr: false,
});

export default function HomeSectionsRenderer() {
  const { content } = useSiteContent();
  const visible = content.settings?.visibleSections || DEFAULT_VISIBLE_SECTIONS;

  return (
    <div className="flex flex-col min-h-screen bg-brand-dark-900 text-slate-100 overflow-x-hidden font-ibm">
      {/* 1. Hero Section (always visible as primary landing anchor) */}
      <HeroSection />

      {/* 2. Media Logo Marquee */}
      {visible.mediaMarquee && <MediaMarquee />}

      {/* 3. Coordinator Announcements & Upcoming Meetings */}
      {visible.announcements && <AnnouncementsSection />}

      {/* 4. Book Store */}
      {visible.books && <BooksSection />}

      {/* 5. Training Courses */}
      {visible.courses && <CoursesSection />}

      {/* 6. Marketing Services */}
      {visible.services && <TrainingTracks />}

      {/* 7. Consultation Booking */}
      {visible.booking && <BookingWidget />}

      {/* 8. About Instructor & TVTC Accreditation */}
      {visible.about && <AboutSection />}

      {/* 9. Media Features */}
      {visible.mediaFeatures && <MediaFeatures />}

      {/* 10. Coordinator Custom Added Blocks */}
      {visible.customBlocks && <CustomBlocksSection />}
    </div>
  );
}
