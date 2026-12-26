"use client";

import React from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileActionBar from "@/components/layout/MobileActionBar";

const CartDrawer = dynamic(() => import("@/components/common/CartDrawer"), { ssr: false });
const GlobalAudioPlayer = dynamic(() => import("@/components/audio/GlobalAudioPlayer"), { ssr: false });
const AbandonedCartModal = dynamic(() => import("@/components/marketing/AbandonedCartModal"), { ssr: false });

export default function PublicSiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isControlPanel = Boolean(pathname?.startsWith("/shawa-panel"));

  if (isControlPanel) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />
      <main className="flex-grow pt-16 sm:pt-20 pb-16 lg:pb-0">{children}</main>
      <Footer />
      <CartDrawer />
      <GlobalAudioPlayer />
      <AbandonedCartModal />
      <MobileActionBar />
    </>
  );
}
