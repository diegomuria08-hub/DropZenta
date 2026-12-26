import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "palomsomjpeuhlxeliwr.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  webpack: (config) => {
    config.resolve.alias["@"] = path.resolve(process.cwd(), "src");
    config.resolve.alias["@frontend"] = path.resolve(process.cwd(), "frontend");
    config.resolve.alias["@backend"] = path.resolve(process.cwd(), "backend");
    return config;
  },
};

export default nextConfig;
