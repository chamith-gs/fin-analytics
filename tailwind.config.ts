import type { Config } from 'tailwindcss'

export default {
    content: ['./index.html', './src/**/*.{ts,tsx}'],
    theme: {
        extend: {
            colors: {
                accent: { DEFAULT: '#0D9488', soft: '#CCFBF1' },
                page: '#F8FAFC',
                line: '#E2E8F0',
                ink: { DEFAULT: '#0F172A', soft: '#64748B' },
                status: { red: '#DC2626', amber: '#D97706', green: '#16A34A' },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
        },
    },
    plugins: [],
} satisfies Config