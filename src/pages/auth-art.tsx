import type { ReactNode } from "react";

/*
 * Karevo's own illustrations for the sign-in and sign-up milestones. Inline
 * SVG, so they load with the page and stay sharp at any size. Decorative: the
 * words beside them say the same thing.
 */

const C = {
  deep: "#290087",
  brand: "#3b00c5",
  mid: "#7640f5",
  light: "#bca3ff",
  pale: "#d8c9ff",
  white: "#ffffff",
  line: "#e4dcf7",
  amber: "#f5b544",
  coral: "#ff8a73",
  mint: "#4cc9a4",
};

function Art({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 360 260" className="h-full w-full" aria-hidden focusable="false">
      {children}
    </svg>
  );
}

/** Two-tone medicine capsule, centred on 0,0. */
function Capsule({ at, rotate, color }: { at: string; rotate: number; color: string }) {
  return (
    <g transform={`translate(${at}) rotate(${rotate})`}>
      <rect x="-29" y="-13" width="58" height="26" rx="13" fill={C.white} />
      <path d="M0-13h-16a13 13 0 0 0 0 26H0z" fill={color} />
      <path d="M-17-6h10" stroke={C.white} strokeOpacity=".6" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  );
}

/** Rounded health cross, centred on 0,0. */
function Cross({ at, rotate = 0, size = 1, color }: { at: string; rotate?: number; size?: number; color: string }) {
  return (
    <path
      transform={`translate(${at}) rotate(${rotate}) scale(${size})`}
      d="M-6-20H6a4 4 0 0 1 4 4v6h6a4 4 0 0 1 4 4V6a4 4 0 0 1-4 4h-6v6a4 4 0 0 1-4 4H-6a4 4 0 0 1-4-4v-6h-6a4 4 0 0 1-4-4V-6a4 4 0 0 1 4-4h6v-6a4 4 0 0 1 4-4z"
      fill={color}
    />
  );
}

/** An open envelope with a 6-digit code on the letter. */
export function MailArt() {
  return (
    <Art>
      <ellipse cx="180" cy="236" rx="118" ry="10" fill={C.deep} opacity=".12" />
      {/* envelope: back, letter, front */}
      <path d="M78 122 170 56a17 17 0 0 1 20 0l92 66v94a16 16 0 0 1-16 16H94a16 16 0 0 1-16-16z" fill={C.deep} />
      <rect x="104" y="36" width="152" height="150" rx="14" fill={C.white} />
      <rect x="124" y="56" width="52" height="9" rx="4.5" fill={C.brand} />
      <rect x="124" y="74" width="112" height="7" rx="3.5" fill={C.line} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <rect x={122 + i * 20} y="94" width="16" height="24" rx="5" fill="#f1ebff" />
          <circle cx={130 + i * 20} cy="106" r="3.5" fill={C.brand} />
        </g>
      ))}
      <path d="M78 122l102 68 102-68v94a16 16 0 0 1-16 16H94a16 16 0 0 1-16-16z" fill={C.mid} />
      <path d="M83 227l76-51 21 14 21-14 76 51a16 16 0 0 1-11 5H94a16 16 0 0 1-11-5z" fill={C.brand} />
      {/* shield: the code keeps the account safe */}
      <g transform="translate(272 80) rotate(8)">
        <path d="M0-31 27-21V3C27 19 15 29 0 35-15 29-27 19-27 3v-24z" fill={C.mint} />
        <path d="M-11 1-3 9 12-8" fill="none" stroke={C.white} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Capsule at="62 82" rotate={-28} color={C.coral} />
      <Cross at="318 160" rotate={14} size={0.75} color={C.amber} />
      <circle cx="44" cy="166" r="11" fill={C.light} />
      <circle cx="226" cy="18" r="6" fill={C.amber} />
    </Art>
  );
}

/** A health card with a tick, and shapes thrown up around it. */
export function ConfirmedArt() {
  return (
    <Art>
      <ellipse cx="180" cy="236" rx="112" ry="10" fill={C.deep} opacity=".12" />
      <g transform="rotate(-5 180 138)">
        <rect x="86" y="66" width="188" height="144" rx="20" fill={C.deep} transform="rotate(9 180 138)" />
        <rect x="86" y="66" width="188" height="144" rx="20" fill={C.white} />
        <circle cx="120" cy="100" r="15" fill={C.pale} />
        <circle cx="120" cy="96" r="5.5" fill={C.brand} />
        <path d="M110 109a10 8 0 0 1 20 0z" fill={C.brand} />
        <rect x="145" y="91" width="78" height="8" rx="4" fill={C.brand} />
        <rect x="145" y="106" width="50" height="7" rx="3.5" fill={C.line} />
        <rect x="105" y="136" width="150" height="7" rx="3.5" fill={C.line} />
        <rect x="105" y="152" width="118" height="7" rx="3.5" fill={C.line} />
        <rect x="105" y="176" width="64" height="17" rx="8.5" fill={C.pale} />
      </g>
      <circle cx="254" cy="186" r="37" fill={C.white} />
      <circle cx="254" cy="186" r="31" fill={C.mint} />
      <path d="m240 187 10 10 19-21" fill="none" stroke={C.white} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      <Capsule at="64 190" rotate={32} color={C.amber} />
      <Cross at="62 74" rotate={-14} color={C.coral} />
      <circle cx="300" cy="70" r="17" fill={C.mid} />
      <path d="M291 66a10 10 0 0 1 8-8" fill="none" stroke={C.white} strokeOpacity=".5" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="196" y="22" width="18" height="18" rx="5" fill={C.light} transform="rotate(24 205 31)" />
      <circle cx="132" cy="32" r="6" fill={C.amber} />
      <circle cx="326" cy="132" r="7" fill={C.light} />
    </Art>
  );
}

/** A closed padlock over a password. */
export function LockArt() {
  return (
    <Art>
      <ellipse cx="180" cy="236" rx="104" ry="10" fill={C.deep} opacity=".12" />
      <path d="M140 116V88a40 40 0 0 1 80 0v28" fill="none" stroke={C.deep} strokeWidth="18" strokeLinecap="round" />
      <rect x="112" y="106" width="136" height="116" rx="26" fill={C.brand} />
      <path d="M112 132a26 26 0 0 1 26-26h22c-22 22-30 72-10 116h-12a26 26 0 0 1-26-26z" fill={C.mid} />
      <circle cx="180" cy="152" r="14" fill={C.white} />
      <path d="M174 158h12l4 28a4 4 0 0 1-4 4h-12a4 4 0 0 1-4-4z" fill={C.white} />
      <g transform="rotate(-6 250 204)">
        <rect x="196" y="186" width="116" height="38" rx="19" fill={C.white} />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={218 + i * 17} cy="205" r="5" fill={C.deep} />
        ))}
        <path d="m285 205 5 5 10-11" fill="none" stroke={C.mint} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Capsule at="70 112" rotate={-34} color={C.coral} />
      <Cross at="290 92" rotate={12} size={0.85} color={C.amber} />
      <circle cx="74" cy="184" r="13" fill={C.light} />
      <circle cx="262" cy="42" r="7" fill={C.mint} />
    </Art>
  );
}
