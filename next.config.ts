import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/account', destination: '/account/orders', permanent: false },
      { source: '/admin', destination: '/admin/dashboard', permanent: false },
      { source: '/vendor', destination: '/vendor/dashboard', permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
};

export default nextConfig;
