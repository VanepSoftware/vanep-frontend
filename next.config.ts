import type { NextConfig } from "next";

import { noindexHeaders } from "./src/lib/site-env";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  headers: async () => noindexHeaders(),
};

export default nextConfig;
