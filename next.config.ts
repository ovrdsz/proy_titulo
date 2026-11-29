import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

function patronBackend() {
  const url = new URL(backendUrl);
  return {
    protocol: url.protocol.replace(":", "") as "http" | "https",
    hostname: url.hostname,
    port: url.port || undefined,
  };
}

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  allowedDevOrigins: ["127.0.0.1", "localhost", "192.168.1.8", "192.168.1.*"],
  images: {
    remotePatterns: [patronBackend()],
  },
  async headers() {
    const sinCacheNiReferencia = {
      key: "Referrer-Policy",
      value: "no-referrer",
    };
    return [
      {
        source: "/restablecer-contrasena",
        headers: [
          sinCacheNiReferencia,
          { key: "Cache-Control", value: "no-store, max-age=0" },
        ],
      },
      {
        source: "/activar-cuenta",
        headers: [
          sinCacheNiReferencia,
          { key: "Cache-Control", value: "no-store, max-age=0" },
        ],
      },
    ];
  },
};

export default nextConfig;
