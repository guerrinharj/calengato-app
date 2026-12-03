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
    delivered_at: string | null;
    payment_status: "paid" | "refunded" | "charged_back";
};

export type RecentOrders =
    | { status: "ready"; orders: AdminOrder[]; hasMore: boolean }
    | { status: "empty" | "unavailable" | "permission_required" };

export async function getRecentOrders(user: User, delivered: boolean, page: number): Promise<RecentOrders> {
    if (user.app_metadata.calengato_orders_admin !== true) {
        return { status: "permission_required" };
    }

    const supabase = await createSupabaseClient();
    if (!supabase) return { status: "unavailable" };

    const pageSize = 20;
    const start = (page - 1) * pageSize;
    const query = supabase.from("orders")
        .select("id,buyer_name,buyer_email,buyer_whatsapp,quantity,total_cents,pickup_point_name,delivery_address,paid_at,delivered_at,payment_status");
    const filtered = delivered
        ? query.not("delivered_at", "is", null)
        : query.eq("payment_status", "paid").is("delivered_at", null);
    const { data, error } = await filtered
        .order(delivered ? "delivered_at" : "created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(start, start + pageSize)
        .overrideTypes<AdminOrder[], { merge: false }>();

    if (error) return { status: "unavailable" };
    return data?.length
        ? { status: "ready", orders: data.slice(0, pageSize), hasMore: data.length > pageSize }
        : { status: "empty" };
}

export type PaymentSummary = {
    id: string;
    buyer_name: string;
    quantity: number;
    total_cents: number;
    created_at: string;
    mercado_pago_id: number | null;
    payment_review: boolean;
    reservation_expires_at: string | null;
};

export type PaymentList =
    | { status: "ready"; payments: PaymentSummary[] }
    | { status: "empty" | "unavailable" | "permission_required" };

const paymentFields = "id,buyer_name,quantity,total_cents,created_at,mercado_pago_id,payment_review,reservation_expires_at";

export async function getPendingPayments(user: User, supabase?: SupabaseClient): Promise<PaymentList> {
    if (user.app_metadata.calengato_orders_admin !== true) {
        return { status: "permission_required" };
    }
    if (!supabase) return { status: "unavailable" };

    const [legacy, attempts] = await Promise.all([
        supabase.from("orders").select(paymentFields)
            .eq("payment_status", "pending")
            .order("created_at", { ascending: false }).order("id", { ascending: false })
            .limit(20).overrideTypes<PaymentSummary[], { merge: false }>(),
        supabase.from("checkout_attempts").select(paymentFields)
            .eq("payment_status", "pending").not("mercado_pago_id", "is", null)
            .order("created_at", { ascending: false }).order("id", { ascending: false })
            .limit(20).overrideTypes<PaymentSummary[], { merge: false }>(),
    ]);

    // Production may still be running the schema from before checkout attempts were introduced.
    if (legacy.error || (attempts.error && !["42P01", "PGRST205"].includes(attempts.error.code))) {
        return { status: "unavailable" };
    }
    const payments = [...(legacy.data ?? []), ...(attempts.data ?? [])]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id))
        .slice(0, 20);
    return payments.length ? { status: "ready", payments } : { status: "empty" };
}

export async function getExpiredOrders(user: User): Promise<PaymentList> {
    if (user.app_metadata.calengato_orders_admin !== true) {
        return { status: "permission_required" };
    }
    const supabase = await createSupabaseClient();
    if (!supabase) return { status: "unavailable" };

    const { data, error } = await supabase.from("orders").select(paymentFields)
        .eq("payment_status", "expired")
        .order("created_at", { ascending: false }).order("id", { ascending: false })
        .limit(20).overrideTypes<PaymentSummary[], { merge: false }>();

    if (error) return { status: "unavailable" };
    return data?.length ? { status: "ready", payments: data } : { status: "empty" };
}
