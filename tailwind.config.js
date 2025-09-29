/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                francois: ["'Francois One'", 'sans-serif'],
                biryani: ["'Biryani'", 'sans-serif'],
            },
        },
    },
    plugins: [],
};
