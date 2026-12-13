/**
 * Blink, the firefly. An original mascot: a small beetle whose tail lamp
 * glows brighter when things click.
 */
export function Blink({ size = 56, glow = 0.6, className = '' }: { size?: number; glow?: number; className?: string }) {
  const g = Math.max(0, Math.min(1, glow));
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className={className} role="img" aria-label="Blink the firefly">
      <defs>
        <radialGradient id="blink-lamp" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7c2" />
          <stop offset="55%" stopColor="#ffc300" stopOpacity={0.9} />
          <stop offset="100%" stopColor="#ffc300" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* glow */}
      <circle cx="40" cy="56" r={14 + 12 * g} fill="url(#blink-lamp)" opacity={0.35 + 0.65 * g} style={{ animation: g > 0.7 ? 'blink-glow 1.8s ease-in-out infinite' : undefined }} />
      {/* wings */}
      <ellipse cx="24" cy="36" rx="13" ry="8" fill="#cfe3ff" opacity="0.85" transform="rotate(-28 24 36)" />
      <ellipse cx="56" cy="36" rx="13" ry="8" fill="#cfe3ff" opacity="0.85" transform="rotate(28 56 36)" />
      {/* body */}
      <ellipse cx="40" cy="44" rx="11" ry="15" fill="var(--fig-mascot)" />
      {/* tail lamp */}
      <ellipse cx="40" cy="55" rx="8.5" ry="7" fill="#ffc300" />
      <ellipse cx="40" cy="54" rx="5" ry="3.5" fill="#fff3a6" opacity={0.4 + 0.6 * g} />
      {/* head */}
      <circle cx="40" cy="26" r="9.5" fill="var(--fig-mascot)" />
      <circle cx="36.5" cy="25" r="2.6" fill="#fff" />
      <circle cx="43.5" cy="25" r="2.6" fill="#fff" />
      <circle cx="37" cy="25.4" r="1.2" fill="#14213d" />
      <circle cx="44" cy="25.4" r="1.2" fill="#14213d" />
      <path d="M37.5 30 Q40 32 42.5 30" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      {/* antennae */}
      <path d="M36 18 Q33 11 28 10" stroke="var(--fig-mascot)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M44 18 Q47 11 52 10" stroke="var(--fig-mascot)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
