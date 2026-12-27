import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const Svg = ({ children, size = 20, ...props }: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    {children}
  </svg>
);

export const ArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);
export const ChevronLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 5l-7 7 7 7" />
  </Svg>
);
export const ChevronRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 5l7 7-7 7" />
  </Svg>
);
export const Close = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);
export const Check = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
export const Phone = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" />
  </Svg>
);
export const Pin = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0112 2.5a7 7 0 017 7C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Svg>
);
export const Clock = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Svg>
);
export const Paperclip = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 11.5l-8.2 8.2a5 5 0 01-7-7L13 4.5a3.5 3.5 0 015 5l-8.2 8.2a2 2 0 01-2.8-2.8L14.5 7.4" />
  </Svg>
);

export const Menu = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 8h16M4 16h16" />
  </Svg>
);
export const Share = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 15V4M8 7.5L12 3.5l4 4" />
    <path d="M6 11H5v9h14v-9h-1" />
  </Svg>
);
export const Turn = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 8L3 12l4 4M17 8l4 4-4 4M3.5 12h17" />
  </Svg>
);

// Feature icons for «Почему дом из бруса» and the steps of «О компании».
export const Factory = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 21h18" />
    <path d="M5 21V10l5 3v-3l5 3V7h4v14" />
    <path d="M8 17h2M13 17h2" />
  </Svg>
);
export const Pencil = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20l1-4L16 5l3 3L8 19l-4 1z" />
    <path d="M13.5 7.5l3 3" />
  </Svg>
);
export const House = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 11l9-7 9 7" />
    <path d="M5 10v10h14V10" />
    <path d="M10 20v-6h4v6" />
  </Svg>
);
export const Ruler = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 16.5L16.5 3 21 7.5 7.5 21z" />
    <path d="M7.5 12l2 2M10.5 9l2 2M13.5 6l2 2" />
  </Svg>
);
export const Shield = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3l7 3v5.5c0 4.5-3 7.7-7 9.5-4-1.8-7-5-7-9.5V6z" />
    <path d="M9 12l2 2 4-4" />
  </Svg>
);
export const Bolt = (p: IconProps) => (
  <Svg {...p}>
    <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
  </Svg>
);
export const Coin = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M10 17V7h3.2a2.6 2.6 0 010 5.2H8.5M8.5 14.6H14" />
  </Svg>
);
export const Tree = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3l5 7h-3l4 6H6l4-6H7z" />
    <path d="M12 16v5" />
  </Svg>
);
export const Leaf = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 4C11 4 5 9 5 17c0 1 .1 2 .3 3C14 20 20 14 20 4z" />
    <path d="M5.5 19.5L13 12" />
  </Svg>
);
