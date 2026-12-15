import type { SVGProps } from 'react';

/** Íconos de trazo fino dibujados para el sistema (1.25 px, sin rellenos). */
const paths = {
  arrow: 'M4 12h15M13 6l6 6-6 6',
  arrowDown: 'M12 4v15M6 13l6 6 6-6',
  arrowLeft: 'M20 12H5M11 6l-6 6 6 6',
  arrowUpRight: 'M7 17 17 7M8 7h9v9',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  menu: 'M3 8h18M3 16h18',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  pin: 'M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  alert: 'M12 3 2 20h20L12 3zM12 10v4M12 17v.5',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
} as const;

export type IconName = keyof typeof paths | 'instagram' | 'tiktok' | 'whatsapp' | 'threads' | 'facebook';

export function Icon({ name, size = 18, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...rest };
  switch (name) {
    case 'instagram':
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r=".6" fill="currentColor" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg {...common}>
          <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.4 5 4.6" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg {...common}>
          <path d="M4 20l1.3-3.9A8.5 8.5 0 1 1 8 19z" />
          <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .9a5 5 0 0 1-2.3-2.3l.9-1-1-2z" />
        </svg>
      );
    case 'threads':
      return (
        <svg {...common}>
          <path d="M16.5 11.2c-.4-2.4-2-3.7-4.3-3.7-2.5 0-4.2 1.8-4.2 4.5s1.6 4.5 4.3 4.5c2 0 3.4-1 3.4-2.6 0-1.7-1.6-2.5-3.6-2.3-1.6.2-2.4 1-2.3 2 .1 1 1.2 1.6 2.4 1.5 2.2-.2 3.6-2 3.6-5.3 0-4-2.6-6.6-6.3-6.6C5.8 3.2 3.5 6.6 3.5 12s2.6 8.8 8 8.8c3.4 0 5.7-1.3 7-3.6" />
        </svg>
      );
    case 'facebook':
      return (
        <svg {...common}>
          <path d="M14.5 21v-7.5h2.5l.5-3h-3V8.8c0-.9.4-1.5 1.6-1.5h1.5V4.6A16 16 0 0 0 15.4 4.5c-2.4 0-3.9 1.4-3.9 4v2H9v3h2.5V21" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d={paths[name]} />
        </svg>
      );
  }
}
