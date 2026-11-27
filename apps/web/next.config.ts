import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static site: no server is needed for individual features.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["@epigrades/engine"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
