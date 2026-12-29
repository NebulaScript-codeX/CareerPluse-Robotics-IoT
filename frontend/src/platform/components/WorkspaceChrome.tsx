import type { ReactNode } from 'react';

interface WorkspaceToolbarProps {
  children: ReactNode;
  className?: string;
}

export function WorkspaceToolbar({ children, className = '' }: WorkspaceToolbarProps) {
  return (
    <div
      className={`flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-[#DCDCD6] bg-white px-2.5 py-1.5 ${className}`}
    >
      {children}
    </div>
  );
}

interface ToolbarGroupProps {
  children: ReactNode;
  className?: string;
  label?: string;
}

export function ToolbarGroup({ children, className = '', label }: ToolbarGroupProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex flex-wrap items-center gap-0.5 border border-[#DCDCD6] bg-[#FAFAF8] p-0.5 ${className}`}
    >
      {children}
    </div>
  );
}

export function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-[#DCDCD6]" />;
}

interface WorkspaceBottomBarProps {
  children: ReactNode;
  className?: string;
}

export function WorkspaceBottomBar({ children, className = '' }: WorkspaceBottomBarProps) {
  return (
    <div
      className={`flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-[#DCDCD6] bg-white px-3 py-1.5 ${className}`}
    >
      {children}
    </div>
  );
}

interface ViewportBannerStackProps {
  children: ReactNode;
}

export function ViewportBannerStack({ children }: ViewportBannerStackProps) {
  return (
    <div className="pointer-events-none absolute inset-x-3 top-2.5 z-20 flex flex-col items-center gap-1.5">
      {children}
    </div>
  );
}
