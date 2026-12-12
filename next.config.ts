import type { NextConfig } from "next";

/*****************************************************
 *
 * Référence : https://nextjs.org/docs/pages/api-reference/config/next-config-js/headers
 *
 *
*****************************************************/

const nextConfig: NextConfig = {
    poweredByHeader: false,
    async headers() {
        return [{
            source: "/:path*",
            headers: [
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                { key: "X-Frame-Options", value: "DENY" },
            ]
        }];
    }
};

export default nextConfig;
