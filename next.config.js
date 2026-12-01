const os = require('node:os');

// IPs deste computador na rede. Mudam com o router, por isso não ficam escritos à mão.
const ipsDaRede = () =>
  Object.values(os.networkInterfaces()).flat()
    .filter((i) => i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Só em desenvolvimento: sem isto o tablet abre a página mas ela não reage.
  allowedDevOrigins: ['127.0.0.1', ...ipsDaRede()],
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;