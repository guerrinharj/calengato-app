import "./storefront.css";
import { sandboxConfig, sandboxPrice } from "@/lib/mercado-pago/sandbox";
import Storefront from "@/components/storefront";

export default function Home() {
    const sandbox = sandboxConfig();
    const testPayment = sandbox ? { publicKey: sandbox.publicKey, amount: sandboxPrice } : undefined;
    return <Storefront testPayment={testPayment} />;
}
