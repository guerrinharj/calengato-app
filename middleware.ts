import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions, isAuthCookie, supabaseConfig } from "@/lib/supabase/config";

export async function middleware(request: NextRequest) {
    const settings = supabaseConfig();
    let response = NextResponse.next({ request });
    if (!settings || !request.cookies.getAll().some(({ name }) => isAuthCookie(name))) {
        return response;
    }

    const supabase = createServerClient(settings.url, settings.key, {
        cookieOptions: authCookieOptions,
        cookies: {
            getAll: () => request.cookies.getAll(),
            setAll(changes, headers) {
                changes.forEach(({ name, value }) => request.cookies.set(name, value));
                const previous = response;
                response = NextResponse.next({ request });
                previous.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
                changes.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
                Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
            },
        },
    });

    await supabase.auth.getClaims();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
}

export const config = { matcher: ["/", "/login", "/admin/:path*", "/api/mercado-pago/checkout"] };
