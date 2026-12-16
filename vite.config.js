import { env } from 'node:process'
import react from '@vitejs/plugin-react'
import svgr from "vite-plugin-svgr"
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
    server: {
        fs: { deny: ['.env', '.env.*', '**/*.{crt,pem}', '**/.git/**', '**/backend/**', '**/.venv/**'] },
        allowedHosts: ['web'],
        proxy: { '/api': env.API_TARGET || 'http://127.0.0.1:8000' },
    },
    plugins: [svgr(), react()],
})
