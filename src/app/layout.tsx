import type { Metadata } from "next";
import { Cairo, Tajawal, Amiri } from "next/font/google";
import dynamic from "next/dynamic";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { AudioProvider } from "@/context/AudioContext";
import { UserAuthProvider } from "@/context/UserAuthContext";
import { SupabaseAuthProvider } from "@/context/SupabaseAuthContext";
import { SiteContentProvider } from "@/context/SiteContentContext";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileActionBar from "@/components/layout/MobileActionBar";

// Dynamically load client-only modals & audio player to eliminate main thread blocking on mobile
const CartDrawer = dynamic(() => import("@/components/common/CartDrawer"), { ssr: false });
const GlobalAudioPlayer = dynamic(() => import("@/components/audio/GlobalAudioPlayer"), { ssr: false });
const EmailOtpAuthModal = dynamic(() => import("@/components/auth/EmailOtpAuthModal"), { ssr: false });
const AbandonedCartModal = dynamic(() => import("@/components/marketing/AbandonedCartModal"), { ssr: false });

const tajawalFont = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-ibm",
  display: "swap",
  preload: true,
});

const cairoFont = Cairo({
  subsets: ["arabic"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-alexandria",
  display: "swap",
  preload: true,
});

const amiriFont = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
  preload: true,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ahmed-alshawa.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "أحمد الشوا | المستشار ومدرب التسويق الرقمي المعتمد",
    template: "%s | أحمد الشوا",
  },
  description: "المنصة الرسمية للمستشار أحمد الشوا. كتب حصرية، برامج تدريبية متخصصة، استشارات تنفيذية VIP لرواد الأعمال وأصحاب المشاريع في السعودية والخليج.",
  keywords: ["أحمد الشوا", "استشارات تسويقية", "كتب التسويق الرقمي", "سيكولوجية الإقناع", "دورات تسويق", "جدة", "السعودية"],
  authors: [{ name: "Ahmed Alshawa" }],
  icons: {
    icon: "/images/logo.jpg",
    apple: "/images/logo.jpg",
  },
  openGraph: {
    type: "website",
    locale: "ar_SA",
    siteName: "منصة المستشار أحمد الشوا",
    title: "أحمد الشوا | المستشار ومدرب التسويق الرقمي المعتمد",
    description: "كتب حصرية، برامج تدريبية معتمدة، واستشارات تسويقية حضورية في جدة وعن بُعد عبر Zoom.",
    images: [
      {
        url: "/images/ahmed-alshawa-hero.jpg",
        width: 1200,
        height: 630,
        alt: "أحمد الشوا - مستشار ومدرب تسويق رقمي معتمد",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "أحمد الشوا | المستشار ومدرب التسويق الرقمي المعتمد",
    description: "كتب حصرية، برامج تدريبية معتمدة، واستشارات تسويقية حضورية في جدة وعن بُعد عبر Zoom.",
    images: ["/images/ahmed-alshawa-hero.jpg"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#050A14",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`dark scroll-smooth ${tajawalFont.variable} ${cairoFont.variable} ${amiriFont.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body className="bg-brand-dark-900 text-slate-100 antialiased min-h-screen flex flex-col font-ibm selection:bg-brand-amber-400 selection:text-slate-950">
        <SupabaseAuthProvider>
          <SiteContentProvider>
            <UserAuthProvider>
              <CartProvider>
                <AudioProvider>
                  <Header />
                  <main className="flex-grow pt-16 sm:pt-20 pb-16 lg:pb-0">{children}</main>
                  <Footer />
                  <CartDrawer />
                  <GlobalAudioPlayer />
                  <EmailOtpAuthModal />
                  <AbandonedCartModal />
                  <MobileActionBar />
                </AudioProvider>
              </CartProvider>
            </UserAuthProvider>
          </SiteContentProvider>
        </SupabaseAuthProvider>
      </body>
    </html>
  );
}
