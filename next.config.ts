import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  serverExternalPackages: ["mammoth", "pdf-lib", "nodemailer"],
  poweredByHeader: false,
};

export default nextConfig;
