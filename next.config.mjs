/** @type {import('next').NextConfig} */
const nextConfig = {
  // mysql2 deve rodar como pacote nativo do Node (não empacotado pelo bundler)
  serverExternalPackages: ["mysql2"],
  poweredByHeader: false,
};

export default nextConfig;
