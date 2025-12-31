/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
  	extend: {
  		fontFamily: {
  			sans: [
  				'Inter',
  				'-apple-system',
  				'BlinkMacSystemFont',
  				'Segoe UI',
  				'Roboto',
  				'sans-serif'
  			],
			serif: [
				'Merriweather',
				'Georgia',
				'serif'
			],
			display: [
				'Inter',
				'system-ui',
				'sans-serif'
			],
  			mono: [
  				'JetBrains Mono',
  				'monospace'
  			]
  		},
  		colors: {
  			background: '#FFFFFF',
  			foreground: '#000000',
  			kindle: {
				black: '#000000',
				white: '#FFFFFF',
				gray: '#333333'
			},
  			muted: {
  				DEFAULT: '#F5F5F5',
  				foreground: '#333333'
  			},
  			primary: {
  				DEFAULT: '#000000',
  				foreground: '#FFFFFF'
  			},
  			border: '#000000',
  			input: '#000000',
  			ring: '#000000'
  		},
  		borderRadius: {
  			lg: '0',
  			md: '0',
  			sm: '0'
  		},
		borderWidth: {
			DEFAULT: '2px',
			'3': '3px',
			'4': '4px'
		}
  	}
  },
  plugins: [require("tailwindcss-animate")]
}