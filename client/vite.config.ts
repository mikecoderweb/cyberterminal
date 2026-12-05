import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // host: true — sayt tarmoqdagi boshqa qurilmalardan ham ochiladi; API faqat shu proxy orqali
  server: { host: true, port: 5174, strictPort: true, fs: { allow: ['.', '../node_modules'] }, proxy: { '/api': { target: 'http://127.0.0.1:4000', xfwd: true } } },
});
