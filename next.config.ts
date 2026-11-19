import type { NextConfig } from "next"
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare"

const nextConfig: NextConfig = {
    cacheComponents: true,
    partialPrefetching: true,
    agentRules: false,
    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
            // Posts are bundled as text since the Worker has no file system to read them from
            "*.md": { condition: { query: "?raw" }, type: "text" },
        },
    },
}

export default nextConfig

initOpenNextCloudflareForDev()
