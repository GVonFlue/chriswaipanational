/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Gallery images arrive as Supabase signed URLs at runtime, so the host is
    // only known from the env var. Unoptimized keeps the build dependency-free.
    unoptimized: true,
  },
};

module.exports = nextConfig;
