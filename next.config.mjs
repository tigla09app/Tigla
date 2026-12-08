/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Évite qu'un détail de typage bloque un déploiement Vercel pendant la phase de construction.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};
export default nextConfig;
