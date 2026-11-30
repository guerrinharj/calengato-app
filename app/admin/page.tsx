import { redirect } from "next/navigation";
import AdminDashboard from "@/components/admin-dashboard";
import { getAdminUser } from "@/lib/supabase/admin";
import { getRecentPaidOrders } from "@/lib/supabase/orders";

export default async function AdminPage() {
    const user = await getAdminUser();
    if (!user) redirect("/login");

    return (
        <main className="admin">
            <AdminDashboard ordersResult={await getRecentPaidOrders(user)} />
        </main>
    );
}
