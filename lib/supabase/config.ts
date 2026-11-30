export const authCookieName = "calengato-auth";

export const authCookieOptions = {
    name: authCookieName,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
};

export function isAuthCookie(name: string) {
    return name === authCookieName || name.startsWith(`${authCookieName}.`);
}

export function supabaseConfig() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    return url && key ? { url, key } : null;
}
