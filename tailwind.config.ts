import type { Config } from 'tailwindcss'

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

export default {
    darkMode: 'class',
    content: ['./index.html', './main.tsx', './src/**/*.{ts,tsx}'],
    theme: {
        extend: {
            colors: {
                accent: { DEFAULT: v('accent'), soft: v('accent-soft') },
                page: v('page'),
                surface: { DEFAULT: v('surface'), muted: v('surface-muted') },
                line: v('line'),
                ink: { DEFAULT: v('ink'), soft: v('ink-soft') },
                up: v('up'),
                down: v('down'),
                status: { red: '#DC3C3D', amber: '#D97706', green: '#16A34A' },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            keyframes: {
                ping2: { '75%, 100%': { transform: 'scale(2.2)', opacity: '0' } },
                flashUp: { '0%': { backgroundColor: 'rgb(var(--up) / 0.18)' }, '100%': { backgroundColor: 'transparent' } },
                flashDown: { '0%': { backgroundColor: 'rgb(var(--down) / 0.18)' }, '100%': { backgroundColor: 'transparent' } },
            },
            animation: {
                ping2: 'ping2 1.8s cubic-bezier(0, 0, 0.2, 1) infinite',
                flashUp: 'flashUp 1.6s ease-out',
                flashDown: 'flashDown 1.6s ease-out',
            },
        },
    },
    plugins: [],
} satisfies Config
