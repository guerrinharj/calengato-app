import "server-only";

export const sandboxPrice = 1;

export function sandboxConfig() {
    const allowedEnvironment = process.env.VERCEL_ENV === "preview" ||
        (process.env.NODE_ENV === "development" && !process.env.VERCEL_ENV);
    if (!allowedEnvironment || process.env.MERCADO_PAGO_TEST_ENABLED !== "true") return null;

    const publicKey = process.env.MERCADO_PAGO_TEST_PUBLIC_KEY?.trim();
    const accessToken = process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN?.trim();
    if (!publicKey?.startsWith("TEST-") || !accessToken?.startsWith("TEST-")) return null;

    return { publicKey, accessToken };
}
