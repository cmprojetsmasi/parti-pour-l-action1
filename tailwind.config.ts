import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: { extend: { colors: { pa: { navy: '#101D3B', blue: '#173B76', red: '#D92735', gold: '#F2B632', cream: '#F7F8FC' } }, boxShadow: { soft: '0 18px 55px rgba(16,29,59,.10)' } } },
  plugins: [],
};
export default config;
