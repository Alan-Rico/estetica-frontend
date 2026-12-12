/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                crema: {
                    DEFAULT: '#FAF7F2',
                    suave: '#F3EDE4',
                },
                marfil: '#FFFFFF',
                arena: '#E5DDD0',
                champagne: '#D9C8B4',
                carbon: '#181512',
                cafe: {
                    DEFAULT: '#6B5D52',
                    claro: '#9A8C80',
                },
                espresso: {
                    DEFAULT: '#3B281E',
                    hover: '#241711',
                },
                caramelo: '#A67B5B',
                oliva: {
                    DEFAULT: '#3E5C45',
                    bg: '#EBF1EC',
                },
                terracota: {
                    DEFAULT: '#A85A32',
                    bg: '#F8ECE6',
                },
                vino: {
                    DEFAULT: '#8C3333',
                    bg: '#F6E9E9',
                },
            },
            fontFamily: {
                sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
                serif: ['Cormorant Garamond', 'Georgia', 'serif'],
            },
        },
    },
    plugins: [],
}