import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// Base path supports GitHub Pages (e.g. /air-saber-ar/) via VITE_BASE_PATH or relative './'
export default defineConfig(function (_a) {
    var mode = _a.mode;
    var env = loadEnv(mode, '.', '');
    return {
        plugins: [react()],
        base: env.VITE_BASE_PATH || './',
        build: {
            outDir: 'dist',
            sourcemap: false,
            rollupOptions: {
                output: {
                    manualChunks: {
                        three: ['three'],
                        mediapipe: ['@mediapipe/tasks-vision'],
                        react: ['react', 'react-dom'],
                    },
                },
            },
        },
        server: {
            port: 5173,
            host: true,
        },
    };
});
