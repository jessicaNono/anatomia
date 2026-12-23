/** Hairline icons drawn for Anatomia (1.5px strokes on a 20px grid), replacing platform-dependent Unicode glyphs. */
const paths = {
  menu: <path d="M3.5 6h13M3.5 10h13M3.5 14h9" />,
  close: <path d="m5.5 5.5 9 9m0-9-9 9" />,
  back: <path d="M16 10H4.5m4.5-4.5L4.5 10 9 14.5" />,
  fullscreen: <path d="M7.5 3.5h-4v4m9-4h4v4m0 5v4h-4m-5 0h-4v-4" />,
  recenter: <><circle cx="10" cy="10" r="5.5" /><circle cx="10" cy="10" r="1.4" fill="currentColor" stroke="none" /><path d="M10 2v2.5M10 15.5V18M2 10h2.5M15.5 10H18" /></>,
  sun: <><circle cx="10" cy="10" r="3.4" /><path d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M4.7 15.3 6 14M14 6l1.3-1.3" /></>,
  moon: <path d="M15.6 12.6A6.2 6.2 0 0 1 7.4 4.4a6.2 6.2 0 1 0 8.2 8.2Z" />,
  info: <><circle cx="10" cy="10" r="7" /><path d="M10 9v4.6M10 6.4v.1" /></>,
  arrowOut: <path d="M7 13 13 7m-5 0h5v5" />,
  heart: <path d="M10 16.2s-6-3.6-6-8.1A3.3 3.3 0 0 1 10 6.3a3.3 3.3 0 0 1 6 1.8c0 4.5-6 8.1-6 8.1Z" />,
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}
