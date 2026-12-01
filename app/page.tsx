import "./storefront.css";
import { sandboxConfig, sandboxPrice } from "@/lib/mercado-pago/sandbox";
import { liveSession, liveStock, liveTestPriceCents } from "@/lib/mercado-pago/live";
import { unstable_noStore as noStore } from "next/cache";
import { getAdminUser } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import Storefront from "@/components/storefront";

export default async function Home({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
    const productionTest = (await searchParams).checkout === "teste";
    if (productionTest && !(await getAdminUser())) redirect("/login");
    const sandbox = productionTest ? null : sandboxConfig();
    const testPayment = sandbox ? { publicKey: sandbox.publicKey, amount: sandboxPrice } : undefined;
    if (process.env.MERCADO_PAGO_LIVE_ENABLED === "true") noStore();
    const live = !sandbox && await liveSession().catch(() => null);
    if (productionTest && !live) redirect("/admin#mp-title");
    const liveCheckout = live ? {
        stock: productionTest ? 1 : liveStock(),
        productionTest,
        testPrice: productionTest ? liveTestPriceCents / 100 : undefined,
    } : undefined;
    return <Storefront testPayment={testPayment} liveCheckout={liveCheckout} initialCheckout={productionTest} />;
}
