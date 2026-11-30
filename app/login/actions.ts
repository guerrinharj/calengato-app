"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/supabase/admin";
import { isAuthCookie } from "@/lib/supabase/config";
import { createSupabaseClient } from "@/lib/supabase/server";

export async function signIn(_previous: { message: string }, form: FormData) {
    const email = form.get("email");
    const password = form.get("password");

    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
        return { message: "Informe seu e-mail e sua senha." };
    }

    const supabase = await createSupabaseClient({ writable: true });
    if (!supabase) return { message: "O login está indisponível no momento." };

    const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
    });
    if (error || !data.user) {
        return { message: error?.status === 429
            ? "Muitas tentativas. Aguarde um pouco antes de tentar novamente."
            : "Não foi possível entrar. Confira suas credenciais." };
    }
    if (!isAdmin(data.user.id)) {
        await clearSession();
        return { message: "Esta conta não tem acesso ao painel administrativo." };
    }

    redirect("/admin");
}

async function clearSession() {
    const client = await createSupabaseClient({ writable: true });
    try {
        await client?.auth.signOut({ scope: "local" });
    } finally {
        const store = await cookies();
        store.getAll().forEach(({ name }) => {
            if (isAuthCookie(name)) store.delete(name);
        });
    }
}

export async function signOut() {
    await clearSession();
    redirect("/login");
}
