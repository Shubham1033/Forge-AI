/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: "build",
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ignored: [
          "**/node_modules/**",
          "**/.git/**",
          "**/build/**",
          "**/.next/**",
          "**/data_storage/**",
          "**/*.db*",
          "**/*.sqlite*"
        ],
        aggregateTimeout: 300,
        poll: false,
      };
    }
    return config;
  },
};

export default nextConfig;
