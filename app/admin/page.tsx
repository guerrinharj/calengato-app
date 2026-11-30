import { redirect } from "next/navigation";
import AdminDashboard from "@/components/admin-dashboard";
import { getAdminUser } from "@/lib/supabase/admin";

export default async function AdminPage() {
    if (!(await getAdminUser())) redirect("/login");

    return (
        <main className="admin">
            <AdminDashboard />
        </main>
    );
}
