import type { HealthPracticumMode } from '../game/types';

interface IconProps {
  className?: string;
}

/**
 * Custom cozy 2.5D inline SVG illustrations for the 4 Health Practicum modules.
 * Styled with warm dark-brown (#4A2E1B) outlines and matte sage / medical teal / cream / terracotta fills
 * to blend seamlessly into Simulasi Anak Kos's hand-illustrated aesthetic without external PNG assets.
 */

export function OsceIllustration({ className = 'w-14 h-14' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Soft warm backdrop */}
      <rect x="4" y="6" width="56" height="52" rx="14" fill="#E5F1EA" stroke="#4A2E1B" strokeWidth="2.2" />
      <ellipse cx="32" cy="51" rx="20" ry="3.5" fill="#4A2E1B" fillOpacity="0.12" />

      {/* Tensimeter cuff (right) */}
      <rect x="35" y="25" width="18" height="22" rx="4" fill="#5D9A86" stroke="#4A2E1B" strokeWidth="2" />
      <rect x="38" y="29" width="12" height="5" rx="2" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="1.4" />
      <line x1="39" y1="39" x2="49" y2="39" stroke="#E5F1EA" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="39" y1="43" x2="46" y2="43" stroke="#E5F1EA" strokeWidth="1.8" strokeLinecap="round" />

      {/* Gauge dial */}
      <circle cx="46" cy="18" r="7.5" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2" />
      <circle cx="46" cy="18" r="4.8" fill="#E5F1EA" />
      <line x1="46" y1="18" x2="49.5" y2="14.5" stroke="#C95E45" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="46" cy="18" r="1.4" fill="#4A2E1B" />

      {/* Stethoscope tubing (left) */}
      <path
        d="M15 16V24C15 30 19 34 24 34C29 34 32 30 32 24V16"
        stroke="#4A2E1B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M15 16V24C15 30 19 34 24 34C29 34 32 30 32 24V16"
        stroke="#3F7D6A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Earpieces */}
      <circle cx="15" cy="15.5" r="2.6" fill="#D97A54" stroke="#4A2E1B" strokeWidth="1.6" />
      <circle cx="32" cy="15.5" r="2.6" fill="#D97A54" stroke="#4A2E1B" strokeWidth="1.6" />

      {/* Tubing down to chestpiece */}
      <path
        d="M23.5 34V42C23.5 46 26.5 48.5 30 48.5C32.5 48.5 34.5 47 34.5 44.5"
        stroke="#4A2E1B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M23.5 34V42C23.5 46 26.5 48.5 30 48.5C32.5 48.5 34.5 47 34.5 44.5"
        stroke="#3F7D6A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Stethoscope bell / chestpiece */}
      <circle cx="21" cy="45" r="6.2" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2.1" />
      <circle cx="21" cy="45" r="3.1" fill="#8FB9A4" stroke="#4A2E1B" strokeWidth="1.4" />
    </svg>
  );
}

export function TriaseIllustration({ className = 'w-14 h-14' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="6" width="56" height="52" rx="14" fill="#F8EFE4" stroke="#4A2E1B" strokeWidth="2.2" />
      <ellipse cx="32" cy="51.5" rx="21" ry="3.4" fill="#4A2E1B" fillOpacity="0.12" />

      {/* Triage clipboard (left) */}
      <rect x="11" y="15" width="24" height="33" rx="4.5" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2" />
      <rect x="17" y="12" width="12" height="5.5" rx="2" fill="#B57A50" stroke="#4A2E1B" strokeWidth="1.8" />

      {/* Color-coded triage priority strips: Red, Amber, Sage Green */}
      <rect x="14.5" y="21.5" width="6" height="5" rx="1.5" fill="#D1564A" stroke="#4A2E1B" strokeWidth="1.3" />
      <line x1="23" y1="24" x2="31" y2="24" stroke="#4A2E1B" strokeWidth="1.8" strokeLinecap="round" />

      <rect x="14.5" y="29.5" width="6" height="5" rx="1.5" fill="#E3A442" stroke="#4A2E1B" strokeWidth="1.3" />
      <line x1="23" y1="32" x2="31" y2="32" stroke="#4A2E1B" strokeWidth="1.8" strokeLinecap="round" />

      <rect x="14.5" y="37.5" width="6" height="5" rx="1.5" fill="#5A9A78" stroke="#4A2E1B" strokeWidth="1.3" />
      <line x1="23" y1="40" x2="31" y2="40" stroke="#4A2E1B" strokeWidth="1.8" strokeLinecap="round" />

      {/* First-aid P3K Kit Box (right foreground, 2.5D depth) */}
      <path d="M40 27V24.5C40 23.1 41.1 22 42.5 22H47.5C48.9 22 50 23.1 50 24.5V27" stroke="#4A2E1B" strokeWidth="2.1" />
      <rect x="33" y="27" width="23" height="21" rx="5" fill="#FFFDF8" stroke="#4A2E1B" strokeWidth="2.1" />
      <rect x="33" y="42" width="23" height="6" rx="2.5" fill="#EADAC6" />
      <rect x="33" y="27" width="23" height="21" rx="5" stroke="#4A2E1B" strokeWidth="2.1" />

      {/* Medical cross */}
      <rect x="42.4" y="31.5" width="4.2" height="12" rx="1.2" fill="#C95848" stroke="#4A2E1B" strokeWidth="1.2" />
      <rect x="38.5" y="35.4" width="12" height="4.2" rx="1.2" fill="#C95848" stroke="#4A2E1B" strokeWidth="1.2" />
      <rect x="43.1" y="32.3" width="2.8" height="10.4" rx="0.8" fill="#C95848" />
    </svg>
  );
}

export function CprIllustration({ className = 'w-14 h-14' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="6" width="56" height="52" rx="14" fill="#F5EBE8" stroke="#4A2E1B" strokeWidth="2.2" />
      <ellipse cx="32" cy="51.5" rx="19" ry="3.2" fill="#4A2E1B" fillOpacity="0.12" />

      {/* Compression rhythm target rings */}
      <circle cx="32" cy="32" r="20" stroke="#D17B6B" strokeWidth="1.8" strokeDasharray="4 3" />
      <circle cx="32" cy="32" r="14.5" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="1.8" />

      {/* Cozy anatomical/cartoon heart */}
      <path
        d="M32 46.5C32 46.5 16.5 37.5 16.5 26.2C16.5 21.3 20.3 17.5 25 17.5C28.2 17.5 30.8 19.3 32 21.6C33.2 19.3 35.8 17.5 39 17.5C43.7 17.5 47.5 21.3 47.5 26.2C47.5 37.5 32 46.5 32 46.5Z"
        fill="#D6685B"
        stroke="#4A2E1B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Highlight */}
      <path d="M21.5 24.5C21.5 22.3 23.2 20.8 25.3 20.8" stroke="#FFE7DF" strokeWidth="2" strokeLinecap="round" />

      {/* Crisp ECG heartbeat wave */}
      <path
        d="M14 32H23.5L26.5 25.5L30.5 38.5L34.5 27.5L37.5 32H50"
        stroke="#4A2E1B"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 32H23.5L26.5 25.5L30.5 38.5L34.5 27.5L37.5 32H50"
        stroke="#FFFDF8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DosisIllustration({ className = 'w-14 h-14' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="6" width="56" height="52" rx="14" fill="#EBF3F1" stroke="#4A2E1B" strokeWidth="2.2" />
      <ellipse cx="32" cy="51.5" rx="20" ry="3.2" fill="#4A2E1B" fillOpacity="0.12" />

      {/* Amber medicine syrup bottle */}
      <rect x="17" y="13" width="12" height="5.5" rx="2" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="2" />
      <path
        d="M19 18.5H27L30 23.5V45.5C30 47.4 28.4 49 26.5 49H19.5C17.6 49 16 47.4 16 45.5V23.5L19 18.5Z"
        fill="#C97E4B"
        stroke="#4A2E1B"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Bottle label */}
      <rect x="16.5" y="28" width="13" height="14" rx="1.5" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="1.5" />
      <rect x="21.8" y="31.2" width="2.4" height="7.6" rx="0.8" fill="#3F7D6A" />
      <rect x="19.2" y="33.8" width="7.6" height="2.4" rx="0.8" fill="#3F7D6A" />

      {/* Measuring cup (right) */}
      <path
        d="M36 27H51L48.5 47C48.3 48.2 47.3 49 46.1 49H40.9C39.7 49 38.7 48.2 38.5 47L36 27Z"
        fill="#FFFDF8"
        stroke="#4A2E1B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Liquid fill inside cup */}
      <path
        d="M37.4 37.5H49.6L48.5 47C48.3 48.2 47.3 49 46.1 49H40.9C39.7 49 38.7 48.2 38.5 47L37.4 37.5Z"
        fill="#8EC3B2"
      />
      {/* Measurement ticks */}
      <line x1="39.5" y1="32" x2="44" y2="32" stroke="#4A2E1B" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="39.8" y1="36.5" x2="45.2" y2="36.5" stroke="#4A2E1B" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="40.3" y1="41" x2="44" y2="41" stroke="#4A2E1B" strokeWidth="1.4" strokeLinecap="round" />
      <path
        d="M36 27H51L48.5 47C48.3 48.2 47.3 49 46.1 49H40.9C39.7 49 38.7 48.2 38.5 47L36 27Z"
        stroke="#4A2E1B"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Cozy two-tone capsule */}
      <g transform="translate(36 14) rotate(24)">
        <rect x="0" y="0" width="15" height="7" rx="3.5" fill="#FFF8EC" stroke="#4A2E1B" strokeWidth="1.8" />
        <path d="M0 3.5C0 1.6 1.6 0 3.5 0H7.5V7H3.5C1.6 7 0 5.4 0 3.5Z" fill="#4E947F" stroke="#4A2E1B" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

export function HealthPracticumIcon({
  mode,
  className,
}: {
  mode: HealthPracticumMode;
  className?: string;
}) {
  switch (mode) {
    case 'osce':
      return <OsceIllustration className={className} />;
    case 'triase':
      return <TriaseIllustration className={className} />;
    case 'cpr':
      return <CprIllustration className={className} />;
    case 'dosis':
      return <DosisIllustration className={className} />;
  }
}
