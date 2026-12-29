interface RankInsigniaProps {
  rankId: string;
  active?: boolean;
  achieved?: boolean;
  size?: number;
}

/**
 * Custom geometric engineering insignia for each of the 7 CareerPluse ranks.
 */
export function RankInsignia({
  rankId,
  active = false,
  achieved = false,
  size = 44,
}: RankInsigniaProps) {
  const stroke = active ? '#0D0F12' : achieved ? '#0D0F12' : '#8A92A2';
  const accent = active || achieved ? '#F2B705' : '#D2D6DE';
  const bg = active ? '#FFF9E2' : achieved ? '#F5F6F8' : '#FAFAFB';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <polygon
        points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
        fill={bg}
        stroke={active ? '#F2B705' : achieved ? '#0D0F12' : '#D6DAE2'}
        strokeWidth={active ? '2' : '1.4'}
      />

      {rankId === 'robotics-explorer' && (
        <>
          <circle cx="24" cy="24" r="9" stroke={stroke} strokeWidth="1.8" />
          <path d="M24 12V16M24 32V36M12 24H16M32 24H36" stroke={stroke} strokeWidth="1.6" />
          <polygon points="24,18 28,24 24,30 20,24" fill={accent} />
        </>
      )}

      {rankId === 'electronics-technician' && (
        <>
          <rect x="14" y="16" width="20" height="16" rx="2" stroke={stroke} strokeWidth="1.8" />
          <path d="M18 16V12M24 16V12M30 16V12M18 32V36M24 32V36M30 32V36" stroke={stroke} strokeWidth="1.5" />
          <path d="M18 24H21L23 20L25 28L27 24H30" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {rankId === 'embedded-developer' && (
        <>
          <rect x="16" y="16" width="16" height="16" rx="2" fill={accent} fillOpacity="0.22" stroke={stroke} strokeWidth="1.8" />
          <rect x="20" y="20" width="8" height="8" rx="1" fill={accent} />
          <path d="M20 16V11M28 16V11M20 32V37M28 32V37M16 20H11M16 28H11M32 20H37M32 28H37" stroke={stroke} strokeWidth="1.5" />
        </>
      )}

      {rankId === 'iot-developer' && (
        <>
          <circle cx="24" cy="24" r="10" stroke={stroke} strokeWidth="1.6" />
          <ellipse cx="24" cy="24" rx="5" ry="10" stroke={stroke} strokeWidth="1.4" />
          <path d="M14 24H34" stroke={stroke} strokeWidth="1.4" />
          <circle cx="24" cy="14" r="2.5" fill={accent} />
          <circle cx="33" cy="24" r="2.5" fill={accent} />
          <circle cx="19" cy="31" r="2.5" fill={accent} />
        </>
      )}

      {rankId === 'robotics-engineer' && (
        <>
          <circle cx="24" cy="24" r="7" stroke={stroke} strokeWidth="1.8" />
          <circle cx="24" cy="24" r="3" fill={accent} />
          <path
            d="M24 12L26 16H22L24 12ZM24 36L26 32H22L24 36ZM12 24L16 22V26L12 24ZM36 24L32 22V26L36 24Z"
            fill={stroke}
          />
          <path d="M15.5 15.5L18.5 18.5M32.5 32.5L29.5 29.5M32.5 15.5L29.5 18.5M15.5 32.5L18.5 29.5" stroke={stroke} strokeWidth="2" />
        </>
      )}

      {rankId === 'automation-specialist' && (
        <>
          <polygon points="16,18 24,13 32,18 32,30 24,35 16,30" stroke={stroke} strokeWidth="1.7" />
          <circle cx="16" cy="18" r="2.4" fill={accent} />
          <circle cx="32" cy="18" r="2.4" fill={accent} />
          <circle cx="24" cy="35" r="2.4" fill={accent} />
          <path d="M16 18L24 24L32 18M24 24V35" stroke={stroke} strokeWidth="1.5" />
          <circle cx="24" cy="24" r="3" fill={stroke} />
        </>
      )}

      {rankId === 'autonomous-systems-architect' && (
        <>
          <polygon points="24,10 36,24 24,38 12,24" stroke={stroke} strokeWidth="1.8" fill={accent} fillOpacity="0.18" />
          <circle cx="24" cy="24" r="5" fill={accent} stroke={stroke} strokeWidth="1.5" />
          <path d="M24 10V19M24 29V38M12 24H19M29 24H36" stroke={stroke} strokeWidth="1.5" />
          <circle cx="24" cy="10" r="2" fill={stroke} />
          <circle cx="24" cy="38" r="2" fill={stroke} />
        </>
      )}
    </svg>
  );
}
