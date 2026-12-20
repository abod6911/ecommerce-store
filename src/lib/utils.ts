import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getAssetPath(path: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
    return path;
  }

  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const strippedPath = cleanPath.replace(/^\/ecommerce-store/, "");
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

  return `${basePath}${strippedPath}`;
}

export function formatSAR(amount: number): string {
  if (isNaN(amount)) return "0 ر.س";
  return `${amount.toLocaleString("en-US")} ر.س`;
}

export function formatNumber(num: number): string {
  return num.toLocaleString("en-US");
}

export function formatArabicDate(dateString: string | Date): string {
  const date = new Date(dateString);
  const options: Intl.DateTimeFormatOptions = {
    calendar: "gregory",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  return new Intl.DateTimeFormat("ar-EG", options).format(date);
}

export function calculateCartSummary(subtotal: number, _shipping: number = 0, _discount: number = 0) {
  const cleanSubtotal = Math.max(0, Math.round(subtotal * 100) / 100);
  return {
    subtotal: cleanSubtotal,
    vatAmount: 0,
    shipping: 0,
    discount: 0,
    total: cleanSubtotal,
  };
}
