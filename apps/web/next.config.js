/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@fuelfinder/shared", "@fuelfinder/ingestion"],
  experimental: {
    serverComponentsExternalPackages: ["@supabase/supabase-js"],
  },
};

module.exports = nextConfig;
