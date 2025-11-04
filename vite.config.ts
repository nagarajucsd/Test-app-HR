import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [react()],

    // ✅ Define global constants if needed
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify(env.VITE_API_URL),
    },

    // ✅ For import shortcuts like "@/components/Button"
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },

    // ✅ Optional: base for production
    base: './',
  };
});
