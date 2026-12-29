interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 22 : 26}
        height={compact ? 22 : 26}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="26" height="26" rx="3" stroke="#141414" strokeWidth="1.75" fill="#FFFFFF" />
        <path d="M7 14H10.5L12.5 8.5L15.5 19.5L17.5 14H21" stroke="#141414" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="21" cy="14" r="2" fill="#C7A42E" />
      </svg>
      <span className="font-display text-[15px] font-bold tracking-[-0.02em] text-[#141414]">
        CareerPluse
      </span>
    </div>
  );
}
