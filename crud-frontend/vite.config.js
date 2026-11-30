import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// same host and port every time, so the laravel cors list stays right
export default defineConfig({
    plugins: [react()],
    server: {
        host: '127.0.0.1',
        port: 5173,
        strictPort: true,
    },
});
