import { redirect } from "next/navigation";
import { Header } from "@/components/header";
import AdminDashboard from "@/components/admin-dashboard";
import { getAdminUser } from "@/lib/supabase/admin";

export default async function AdminPage() {
    if (!(await getAdminUser())) redirect("/login");

    return (
        <>
            <Header area="admin" />
            <main className="admin">
                <AdminDashboard />
            </main>
        </>
    );
}
