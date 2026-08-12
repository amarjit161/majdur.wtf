import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    qualities: [40, 75, 85],
  },
  allowedDevOrigins: ["192.168.68.48"],
};

export default nextConfig;
