import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authCookieOptions, supabaseConfig } from "./config";

export async function createSupabaseClient({ writable = false } = {}) {
    const cookieStore = await cookies();
    const config = supabaseConfig();
    if (!config) return null;

    return createServerClient(config.url, config.key, {
        cookieOptions: authCookieOptions,
        cookies: {
            getAll: () => cookieStore.getAll(),
            setAll(changes) {
                if (!writable) return;
                changes.forEach(({ name, value, options }) => {
                    cookieStore.set(name, value, options);
                });
            },
        },
    });
}
