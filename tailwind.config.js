export default {
  darkMode: 'class', // required for Flowbite + Tailwind dark mode
  content: [
    './index.html',
    './src/**/*.{vue,js,ts}',
    './node_modules/flowbite/**/*.js',
  ],
  theme: {
    extend: {
      screens: {
        // iPhone12 portrait test
        'iphone-12': '390px',
        '3xl': '1600px', // custom breakpoint
        '@580': { raw: '(min-width: 580px)' }, // container query
      },
      // fontFamily: {
      //   sans: ['"Open Sans"', 'sans-serif'],
      // },
      colors: {
        'flex-dark': rgb(43, 80, 116),
        'flex-blue': rgb(60, 134, 205),
        'flexben-lite': '#153A60',
      },
    },
  },
  plugins: [require('flowbite/plugin')],
  safelist: [
    'bg-pale-silver',
    'text-gray-700',
    'hover:text-flexben-blue',
    'hover:text-white',
    'bg-flexben-blue',
    'bg-dark-blue-800',
    'text-flexben-blue',
    'text-white',
    'text-gray-800',
  ],
}
