import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/search",
        destination: "/explore",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
