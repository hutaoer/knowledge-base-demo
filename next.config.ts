import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "@zilliz/milvus2-sdk-node"],
};

export default nextConfig;
