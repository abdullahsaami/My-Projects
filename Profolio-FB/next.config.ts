import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Required for Cloudflare Pages/Workers deployment.
  // Next.js image optimization uses a Node.js server which is unavailable
  // on Cloudflare's edge runtime. This setting disables server-side
  // image processing — all images are served as-is (still works fine on Vercel).
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
