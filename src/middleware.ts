import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const SECURITY_HEADERS: Record<string, string> = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "X-XSS-Protection": "1; mode=block",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Permitted-Cross-Domain-Policies": "none",
};

function applySecurityHeaders(res: NextResponse, isPrivateRoute = false): NextResponse {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(k, v);
  }
  if (isPrivateRoute) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  }
  return res;
}

export async function middleware(request: NextRequest) {
  let urlPath = "";
  try {
    urlPath = decodeURIComponent(request.nextUrl.pathname || "");
  } catch {
    return applySecurityHeaders(new NextResponse("Bad Request", { status: 400 }));
  }
  const queryStr = request.nextUrl.search || "";

  // Block path traversal & basic XSS/SQLi probe patterns
  if (
    urlPath.includes("..") ||
    /<script|javascript:|onerror=|onload=/i.test(urlPath + queryStr)
  ) {
    return applySecurityHeaders(
      new NextResponse("Bad Request", { status: 400 })
    );
  }

  // Block legacy/guessed admin and dashboard routes completely
  if (
    urlPath === "/admin" ||
    urlPath.startsWith("/admin/") ||
    urlPath === "/dashboard" ||
    urlPath.startsWith("/dashboard/")
  ) {
    return applySecurityHeaders(new NextResponse("Not Found", { status: 404 }), true);
  }

  const isPanelSubRoute = urlPath.startsWith("/shawa-panel/");
  const isPrivateRoute =
    urlPath === "/shawa-panel" ||
    isPanelSubRoute ||
    urlPath === "/account" ||
    urlPath.startsWith("/account/");

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isSupabaseActive = Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      !supabaseUrl.includes("demo-alshawa-platform") &&
      !supabaseAnonKey.includes("demo-alshawa")
  );

  if (isSupabaseActive && supabaseUrl && supabaseAnonKey) {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: "", ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Enforce server-side admin verification on /shawa-panel/* sub-routes when Supabase is active
    // (/shawa-panel root stays accessible so the authorized admin can sign in)
    if (isPanelSubRoute) {
      if (!user) {
        return applySecurityHeaders(new NextResponse("Not Found", { status: 404 }), true);
      }

      const appRole = user.app_metadata?.role;
      let isAdminUser = appRole === "admin" || appRole === "super_admin";

      if (!isAdminUser) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        isAdminUser =
          profile?.role === "admin" || profile?.role === "super_admin";
      }

      if (!isAdminUser) {
        return applySecurityHeaders(new NextResponse("Not Found", { status: 404 }), true);
      }
    }
  }

  return applySecurityHeaders(response, isPrivateRoute);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
