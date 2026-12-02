import "server-only";
import type { User } from "@supabase/supabase-js";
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
    payment_status: "paid" | "pending";
    created_at: string;
    paid_at: string | null;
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
        .select("id,buyer_name,buyer_email,buyer_whatsapp,quantity,total_cents,pickup_point_name,delivery_address,payment_status,created_at,paid_at")
        .or(`payment_status.eq.paid,and(payment_status.eq.pending,reservation_expires_at.gt.${new Date().toISOString()})`)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(20)
        .overrideTypes<AdminOrder[], { merge: false }>();

    if (error) return { status: "unavailable" };
    return data?.length ? { status: "ready", orders: data } : { status: "empty" };
}
