import MercadoPagoConnection from "@/components/mercado-pago-connection";
import { mercadoPagoConfig } from "@/lib/mercado-pago/connection";
import { redirect } from "next/navigation";
import AdminDashboard from "@/components/admin-dashboard";
import { getAdminUser } from "@/lib/supabase/admin";
import { getRecentPaidOrders } from "@/lib/supabase/orders";

export default async function AdminPage() {
    const user = await getAdminUser();
    if (!user) redirect("/login");

    const config = mercadoPagoConfig();
    const connection = await config?.db.select("seller_id,token_expires_at").eq("id", 1).single();

    return (
        <main className="admin">
            <AdminDashboard ordersResult={await getRecentPaidOrders(user)} />
            <section className="panel" aria-labelledby="mp-title">
                <h2 id="mp-title">Conta recebedora · Mercado Pago</h2>
                {!config || !connection?.data ? (
                    <p>Configuração do servidor pendente.</p>
                ) : connection.data.seller_id ? (
                    <p>
                        Conta {connection.data.seller_id} vinculada.
                        {Date.parse(connection.data.token_expires_at) <= Date.now() && " Autorização expirada."}
                    </p>
                ) : (
                    <MercadoPagoConnection />
                )}
            </section>
        </main>
    );
}
