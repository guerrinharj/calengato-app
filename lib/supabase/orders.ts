import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSupabaseClient } from "./server";

export type AdminOrder = {
    id: string;
    buyer_name: string;
    buyer_email: string;
    buyer_whatsapp: string;
    quantity: number;
    total_cents: number;
    pickup_point_name: string | null;
    delivery_address: {
        street: string;
        number: string;
        complement?: string;
        city?: string;
        state?: string;
        postalCode: string;
    } | null;
    paid_at: string;
};

export type RecentOrders =
    | { status: "ready"; orders: AdminOrder[] }
    | { status: "empty" | "unavailable" | "permission_required" };

export async function getRecentOrders(user: User): Promise<RecentOrders> {
    if (user.app_metadata.calengato_orders_admin !== true) {
        return { status: "permission_required" };
    }

    const supabase = await createSupabaseClient();
    if (!supabase) return { status: "unavailable" };

    const { data, error } = await supabase
        .from("orders")
        .select("id,buyer_name,buyer_email,buyer_whatsapp,quantity,total_cents,pickup_point_name,delivery_address,paid_at")
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(20)
        .overrideTypes<AdminOrder[], { merge: false }>();

    if (error) return { status: "unavailable" };
    return data?.length ? { status: "ready", orders: data } : { status: "empty" };
}

export type PendingPayment = {
    id: string;
    buyer_name: string;
    quantity: number;
    total_cents: number;
    created_at: string;
    mercado_pago_id: number | null;
    payment_review: boolean;
};

export async function getPendingPayments(user: User, supabase?: SupabaseClient) {
    if (user.app_metadata.calengato_orders_admin !== true) {
        return { status: "permission_required" } as const;
    }
    if (!supabase) return { status: "unavailable" } as const;

    const fields = "id,buyer_name,quantity,total_cents,created_at,mercado_pago_id,payment_review";
    const [legacy, attempts] = await Promise.all([
        supabase.from("orders").select(fields)
            .eq("payment_status", "pending")
            .order("created_at", { ascending: false }).order("id", { ascending: false })
            .limit(20).overrideTypes<PendingPayment[], { merge: false }>(),
        supabase.from("checkout_attempts").select(fields)
            .eq("payment_status", "pending").not("mercado_pago_id", "is", null)
            .order("created_at", { ascending: false }).order("id", { ascending: false })
            .limit(20).overrideTypes<PendingPayment[], { merge: false }>(),
    ]);

    // Production may still be running the schema from before checkout attempts were introduced.
    if (legacy.error || (attempts.error && !["42P01", "PGRST205"].includes(attempts.error.code))) {
        return { status: "unavailable" } as const;
    }
    const payments = [...(legacy.data ?? []), ...(attempts.data ?? [])]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id))
        .slice(0, 20);
    return payments.length ? { status: "ready", payments } as const : { status: "empty" } as const;
}
