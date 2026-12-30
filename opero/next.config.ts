import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  logging: {
    // Server Function logs include arguments, which can contain credentials.
    serverFunctions: false,
  },
  experimental: {
    serverActions: {
      // Allow a 2 MB logo plus form fields and multipart overhead.
      bodySizeLimit: "3mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        port: "",
        pathname: "/storage/v1/object/sign/**",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        port: "",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    const verificationHeaders = [
      { key: "Cache-Control", value: "no-store" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ];
    const framingHeaders = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
    ];

    return [
      {
        source: "/",
        headers: framingHeaders,
      },
      {
        source: "/:path*",
        headers: framingHeaders,
      },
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


