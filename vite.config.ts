import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], server: { port: 5173, proxy: { '/api/auth': 'http://localhost:3001', '/trpc': 'http://localhost:3001', '/healthz': 'http://localhost:3001' } } });
