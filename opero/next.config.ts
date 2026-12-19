import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        port: "",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async headers() {
    const verificationHeaders = [
      { key: "Cache-Control", value: "no-store" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ];

    return [
      {
        source: "/verify-email",
        headers: verificationHeaders,
      },
      {
        source: "/verify-email/:path*",
        headers: verificationHeaders,
      },
      {
        source: "/auth/verify-email",
        headers: verificationHeaders,
      },
    ];
  },
};



export default nextConfig;


