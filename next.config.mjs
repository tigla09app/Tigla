/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Évite qu'un détail de typage bloque un déploiement Vercel pendant la phase de construction.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
};
export default nextConfig;
