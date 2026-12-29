const baseUrl = import.meta.env.BASE_URL;

export const BRAND = {
  name: 'STAGEX PRO',
  tagline: 'Design. Visualize. Control.',
  colors: {
    green: '#00E6A0',
    greenBright: '#00FFB3',
    background: '#090D12',
    charcoal: '#151B22',
    white: '#F5F7FA',
    grey: '#89939F',
  },
  logo: {
    primary: `${baseUrl}brand/stagex-pro-logo.svg`,
    icon: `${baseUrl}brand/stagex-pro-icon.svg`,
    monochrome: `${baseUrl}brand/stagex-pro-monochrome.svg`,
    appIcon: `${baseUrl}brand/stagex-pro-app-icon.svg`,
  },
} as const;
