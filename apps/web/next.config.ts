import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // The original catalog already lives on the public, local-storage-only path.
  // Resolve the launch URL before any session middleware can redirect it.
  async redirects() {
    return [{ source: "/", destination: "/seguimientos/index.html", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
