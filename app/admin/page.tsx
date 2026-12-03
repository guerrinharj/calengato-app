import "../backoffice.css";
import Link from "next/link";
import ReconcilePaymentForm from "@/components/reconcile-payment-form";
import MercadoPagoConnection from "@/components/mercado-pago-connection";
import { liveActivationIssues } from "@/lib/mercado-pago/live";
import { mercadoPagoConfig, sellerCredentials } from "@/lib/mercado-pago/connection";
import { redirect } from "next/navigation";
import { signOut } from "@/app/login/actions";
import AdminDashboard from "@/components/admin-dashboard";
import { getAdminUser } from "@/lib/supabase/admin";
import { getExpiredOrders, getPendingPayments, getRecentOrders } from "@/lib/supabase/orders";

function connectionIssue(result: { status: number; error: { code: string } | null } | undefined) {
    const code = result?.error?.code;
    if (code === "PGRST205" || code === "42P01" || code === "42703") {
        return "A tabela de conexão está ausente ou incompleta. Aplique a migração 20261201000000_mercado_pago_connection.sql no Supabase deste projeto.";
    }
    if (result?.status === 401 || result?.status === 403 || code === "42501") {
        return "O Supabase recusou a chave ou a permissão. Confira se SUPABASE_SERVICE_ROLE_KEY e NEXT_PUBLIC_SUPABASE_URL são do mesmo projeto e se a migração de conexão foi aplicada.";
    }
    if (result && !result.error) {
        return "A tabela de conexão existe, mas falta o registro inicial. Confira o passo de inicialização no README.";
    }
    return "O Supabase não respondeu à consulta de conexão. Confira a configuração e tente novamente.";
}

export default async function AdminPage({ searchParams }: {
    searchParams: Promise<{ pedidos?: string; pagina?: string }>;
}) {
    const user = await getAdminUser();
    if (!user) redirect("/login");

    const params = await searchParams;
    const delivered = params.pedidos === "entregues";
    const requestedPage = Number(params.pagina ?? 1);
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10000 ? requestedPage : 1;

    const config = mercadoPagoConfig();
    const connection = await config?.db.select("seller_id,token_expires_at").eq("id", 1).maybeSingle();

    const migration = config && connection?.data
        ? await config.supabase.from("orders").select("id", { count: "exact", head: true }).eq("payment_review", true)
        : null;
    const missing = ["NEXT_PUBLIC_SITE_URL", "MERCADO_PAGO_CLIENT_ID", "MERCADO_PAGO_CLIENT_SECRET",
        "MERCADO_PAGO_TOKEN_ENCRYPTION_KEY", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]
        .filter((key) => !process.env[key]?.trim());

    const issues = liveActivationIssues();
    const expired = !!connection?.data?.seller_id && Date.parse(connection.data.token_expires_at) <= Date.now();
    const connected = config && connection?.data?.seller_id && !expired ? await sellerCredentials(config) : null;
    if (connection?.data && !connection.data.seller_id) issues.push("Gere um link e aguarde a autorização da titular.");
    if (expired) issues.push("A autorização da conta recebedora expirou.");
    if (connection?.data?.seller_id && !expired && !connected) {
        issues.push("Não foi possível ler as credenciais da conta vinculada. Confira a chave de criptografia do vínculo.");
    }
    if (migration?.error) issues.push("Aplique a migração de pedidos e pagamentos.");

    const [ordersResult, pendingResult, expiredResult] = await Promise.all([
        getRecentOrders(user, delivered, page),
        delivered ? null : getPendingPayments(user, config?.supabase),
        delivered ? null : getExpiredOrders(user),
    ]);

    return (
        <main className="backoffice backoffice-admin">
            <header className="backoffice-header">
                <span className="backoffice-brand">Calengato</span>
                <nav className="backoffice-actions" aria-label="Administração">
                    <Link href="/" className="backoffice-link">Ver calendário ↗</Link>
                    <form action={signOut}>
                        <button className="backoffice-button" type="submit">Sair</button>
                    </form>
                </nav>
            </header>
            <div className="backoffice-admin-layout">
                <AdminDashboard ordersResult={ordersResult} pendingResult={pendingResult} expiredResult={expiredResult}
                    delivered={delivered} page={page} />
                <section className="backoffice-payment" aria-labelledby="mp-title">
                    <h2 id="mp-title">Conta recebedora · Mercado Pago</h2>
                    {!config ? (
                        <p>{missing.length ? `Variáveis ausentes: ${missing.join(", ")}.` :
                            "Confira a URL HTTPS do site e a chave de criptografia de 32 bytes."}</p>
                    ) : !connection?.data ? (
                        <p>{connectionIssue(connection)}</p>
                    ) : connection.data.seller_id ? (
                        <p>
                            Conta {connection.data.seller_id} vinculada.
                            {Date.parse(connection.data.token_expires_at) <= Date.now() && " Autorização expirada."}
                        </p>
                    ) : (
                        <MercadoPagoConnection />
                    )}
                    {connection?.data && issues.length > 0 && (
                        <ul>{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
                    )}
                    {connected && !issues.length && (
                        <Link className="backoffice-button" href="/?checkout=teste">Testar Pix ou cartão por R$ 1,00</Link>
                    )}
                    {connected && user.app_metadata.calengato_orders_admin === true && <ReconcilePaymentForm />}
                    {!!migration?.count && <p>Há {migration.count} pedido(s) com pagamento para revisão.</p>}
                </section>
            </div>
        </main>
    );
}
