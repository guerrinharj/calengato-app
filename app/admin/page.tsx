import MercadoPagoConnection from "@/components/mercado-pago-connection";
import { liveConfig, liveStock } from "@/lib/mercado-pago/live";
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

    const migration = config && connection?.data
        ? await config.supabase.from("orders").select("id", { count: "exact", head: true }).eq("payment_review", true)
        : null;
    const missing = ["NEXT_PUBLIC_SITE_URL", "MERCADO_PAGO_CLIENT_ID", "MERCADO_PAGO_CLIENT_SECRET",
        "MERCADO_PAGO_TOKEN_ENCRYPTION_KEY", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]
        .filter((key) => !process.env[key]?.trim());

    return (
        <main className="admin">
            <AdminDashboard ordersResult={await getRecentPaidOrders(user)} />
            <section className="panel" aria-labelledby="mp-title">
                <h2 id="mp-title">Conta recebedora · Mercado Pago</h2>
                {!config ? (
                    <p>{missing.length ? `Variáveis ausentes: ${missing.join(", ")}.` :
                        "Confira a URL HTTPS do site e a chave de criptografia de 32 bytes."}</p>
                ) : !connection?.data ? (
                    <p>Não foi possível consultar a conta. Confira a migração de conexão e a chave service_role.</p>
                ) : connection.data.seller_id ? (
                    <p>
                        Conta {connection.data.seller_id} vinculada.
                        {Date.parse(connection.data.token_expires_at) <= Date.now() && " Autorização expirada."}
                    </p>
                ) : (
                    <MercadoPagoConnection />
                )}
                {connection?.data && (
                    <p>
                        {migration?.error ? "Aplique a migração de pedidos e pagamentos. " : ""}
                        {!liveStock() ? "Informe a tiragem confirmada em CALENGATO_CONFIRMED_STOCK. " : ""}
                        {!process.env.MERCADO_PAGO_WEBHOOK_SECRET ? "Configure o segredo do webhook. " : ""}
                        {(!liveConfig() || migration?.error || !connection.data.seller_id ||
                            Date.parse(connection.data.token_expires_at) <= Date.now()) && "Checkout desativado."}
                        {!!migration?.count && ` Há ${migration.count} pedido(s) com pagamento para revisão.`}
                    </p>
                )}
            </section>
        </main>
    );
}
