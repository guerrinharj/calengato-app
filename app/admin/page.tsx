import { Header } from "@/components/header";
import AdminDashboard from "@/components/admin-dashboard";
export default function AdminPage() {
    return (
        <>
            <Header area="admin" />
            <main className="admin">
                <AdminDashboard />
            </main>
        </>
    );
}
