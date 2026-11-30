import "server-only";
import { createSupabaseClient } from "./server";

export function isAdmin(userId: string) {
    return Boolean(userId) && (process.env.SUPABASE_ADMIN_USER_IDS ?? "")
        .split(",")
        .some((id) => id.trim().toLowerCase() === userId.toLowerCase());
}

export async function getAdminUser() {
    const supabase = await createSupabaseClient();
    if (!supabase) return null;
    const { data: { user }, error } = await supabase.auth.getUser();
    return !error && user && isAdmin(user.id) ? user : null;
}
