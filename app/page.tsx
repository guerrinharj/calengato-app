import "./storefront.css";
import { sandboxConfig, sandboxPrice } from "@/lib/mercado-pago/sandbox";
import { liveSession, liveStock } from "@/lib/mercado-pago/live";
import { unstable_noStore as noStore } from "next/cache";
import Storefront from "@/components/storefront";

export default async function Home() {
    const sandbox = sandboxConfig();
    const testPayment = sandbox ? { publicKey: sandbox.publicKey, amount: sandboxPrice } : undefined;
    if (process.env.MERCADO_PAGO_LIVE_ENABLED === "true") noStore();
    const live = !sandbox && await liveSession().catch(() => null);
    const liveCheckout = live ? { stock: liveStock() } : undefined;
    return <Storefront testPayment={testPayment} liveCheckout={liveCheckout} />;
}
