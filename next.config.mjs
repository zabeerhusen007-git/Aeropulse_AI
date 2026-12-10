/** @type {import('next').NextConfig} */
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const nextConfig = {
  outputFileTracingRoot: __dirname,
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'three',
      '@react-three/drei',
      '@react-three/fiber',
      'recharts',
      'framer-motion',
    ],
  },
};

export default nextConfig;
