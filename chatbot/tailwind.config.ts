import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'op-blue': '#0066CC',
        'op-dark': '#1a1a2e',
        'op-light': '#f8f9fa',
      },
    },
  },
  plugins: [],
}
export default config
