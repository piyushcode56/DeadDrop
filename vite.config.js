import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    watch: { ignored: ['**/uploads/**'] },
    // Never let the dev server hand out secrets, server code or stored files
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/uploads/**', '**/src/server/**', '*.sql'] },
  },
});
