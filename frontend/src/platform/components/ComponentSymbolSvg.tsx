interface SymbolProps {
  symbolKey: string;
  className?: string;
}

export function ComponentSymbolSvg({ symbolKey, className = 'h-12 w-24' }: SymbolProps) {
  return (
    <svg viewBox="0 0 120 48" fill="none" className={className} aria-label={`${symbolKey} schematic symbol`}>
      {symbolKey === 'resistor' && (
        <path d="M8 24H26L32 12L42 36L52 12L62 36L72 12L82 36L88 24H112" stroke="#141414" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {symbolKey === 'led' && (
        <>
          <line x1="10" y1="26" x2="44" y2="26" stroke="#141414" strokeWidth="2.2" />
          <polygon points="44,12 44,40 72,26" fill="none" stroke="#141414" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="72" y1="12" x2="72" y2="40" stroke="#141414" strokeWidth="2.2" />
          <line x1="72" y1="26" x2="110" y2="26" stroke="#141414" strokeWidth="2.2" />
          <path d="M62 11L72 3M71 14L81 6" stroke="#C7A42E" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M68 3H72V7M77 6H81V10" stroke="#C7A42E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {symbolKey === 'diode' && (
        <>
          <line x1="12" y1="24" x2="45" y2="24" stroke="#141414" strokeWidth="2.2" />
          <polygon points="45,10 45,38 75,24" fill="none" stroke="#141414" strokeWidth="2.2" />
          <line x1="75" y1="10" x2="75" y2="38" stroke="#141414" strokeWidth="2.4" />
          <line x1="75" y1="24" x2="108" y2="24" stroke="#141414" strokeWidth="2.2" />
        </>
      )}
      {symbolKey === 'capacitor' && (
        <>
          <line x1="12" y1="24" x2="54" y2="24" stroke="#141414" strokeWidth="2.2" />
          <line x1="54" y1="8" x2="54" y2="40" stroke="#141414" strokeWidth="2.5" />
          <path d="M68 8C63 16 63 32 68 40" stroke="#141414" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="65" y1="24" x2="108" y2="24" stroke="#141414" strokeWidth="2.2" />
          <text x="41" y="14" fontSize="11" fill="#5C5C58" fontFamily="IBM Plex Mono">+</text>
        </>
      )}
      {(symbolKey === 'battery' || symbolKey === 'voltage_source') && (
        <>
          <line x1="12" y1="24" x2="52" y2="24" stroke="#141414" strokeWidth="2.2" />
          <line x1="52" y1="14" x2="52" y2="34" stroke="#141414" strokeWidth="3.2" />
          <line x1="66" y1="7" x2="66" y2="41" stroke="#141414" strokeWidth="2.2" />
          <line x1="66" y1="24" x2="108" y2="24" stroke="#141414" strokeWidth="2.2" />
          <text x="72" y="13" fontSize="11" fill="#B42318" fontFamily="IBM Plex Mono">+</text>
          <text x="39" y="14" fontSize="11" fill="#5C5C58" fontFamily="IBM Plex Mono">−</text>
        </>
      )}
      {symbolKey === 'ground' && (
        <>
          <line x1="60" y1="6" x2="60" y2="24" stroke="#141414" strokeWidth="2.2" />
          <line x1="38" y1="24" x2="82" y2="24" stroke="#141414" strokeWidth="2.4" />
          <line x1="46" y1="32" x2="74" y2="32" stroke="#141414" strokeWidth="2.2" />
          <line x1="53" y1="40" x2="67" y2="40" stroke="#141414" strokeWidth="2" />
        </>
      )}
      {(symbolKey === 'switch' || symbolKey === 'push_button') && (
        <>
          <line x1="12" y1="28" x2="40" y2="28" stroke="#141414" strokeWidth="2.2" />
          <circle cx="42" cy="28" r="3.5" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
          <line x1="45" y1="26" x2="76" y2="14" stroke="#141414" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="78" cy="28" r="3.5" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
          <line x1="82" y1="28" x2="108" y2="28" stroke="#141414" strokeWidth="2.2" />
        </>
      )}
      {symbolKey === 'potentiometer' && (
        <>
          <path d="M12 28H30L36 18L44 38L52 18L60 38L68 18L76 38L82 28H108" stroke="#141414" strokeWidth="2.1" strokeLinejoin="round" />
          <line x1="56" y1="4" x2="56" y2="15" stroke="#C7A42E" strokeWidth="2" />
          <polygon points="51,14 61,14 56,21" fill="#C7A42E" />
        </>
      )}
      {(symbolKey === 'mcu' || symbolKey === 'breadboard' || symbolKey === 'multimeter' || symbolKey === 'oscilloscope' || symbolKey === 'sensor') && (
        <>
          <rect x="28" y="8" width="64" height="32" rx="2" stroke="#141414" strokeWidth="2.1" fill="#FFFFFF" />
          <line x1="10" y1="16" x2="28" y2="16" stroke="#141414" strokeWidth="1.8" />
          <line x1="10" y1="24" x2="28" y2="24" stroke="#141414" strokeWidth="1.8" />
          <line x1="10" y1="32" x2="28" y2="32" stroke="#141414" strokeWidth="1.8" />
          <line x1="92" y1="16" x2="110" y2="16" stroke="#141414" strokeWidth="1.8" />
          <line x1="92" y1="24" x2="110" y2="24" stroke="#141414" strokeWidth="1.8" />
          <line x1="92" y1="32" x2="110" y2="32" stroke="#141414" strokeWidth="1.8" />
          <text x="60" y="28" textAnchor="middle" fontSize="11" fontWeight="600" fill="#141414" fontFamily="IBM Plex Mono">
            {symbolKey === 'mcu' ? 'MCU' : symbolKey === 'multimeter' ? 'DMM' : symbolKey === 'oscilloscope' ? 'OSC' : symbolKey === 'sensor' ? 'SNS' : 'BB'}
          </text>
        </>
      )}
      {(symbolKey === 'buzzer' || symbolKey === 'motor' || symbolKey === 'wire') && (
        <>
          <line x1="12" y1="24" x2="40" y2="24" stroke="#141414" strokeWidth="2.2" />
          {symbolKey === 'wire' ? (
            <line x1="40" y1="24" x2="80" y2="24" stroke="#C7A42E" strokeWidth="2.6" />
          ) : (
            <>
              <circle cx="60" cy="24" r="17" stroke="#141414" strokeWidth="2.2" fill="#FFFFFF" />
              <text x="60" y="29" textAnchor="middle" fontSize="13" fontWeight="700" fill="#141414" fontFamily="IBM Plex Mono">
                {symbolKey === 'motor' ? 'M' : 'BZ'}
              </text>
            </>
          )}
          <line x1="80" y1="24" x2="108" y2="24" stroke="#141414" strokeWidth="2.2" />
        </>
      )}
    </svg>
  );
}
