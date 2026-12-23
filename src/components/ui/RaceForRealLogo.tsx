import React from "react";

export interface RaceForRealLogoProps {
  variant?: "full" | "compact";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: { mark: "h-8 w-8", name: "text-lg", gap: "gap-2.5" },
  md: { mark: "h-11 w-11", name: "text-2xl", gap: "gap-3" },
  lg: { mark: "h-14 w-14", name: "text-[clamp(1.6rem,5vw,2.8rem)]", gap: "gap-3.5" },
} as const;

function RaceMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className} fill="none">
      <path d="M8 48 28 8h28L36 48H8Z" fill="currentColor" className="text-lc-volt" />
      <path d="m24 45 12-24h14L38 45H24Z" fill="currentColor" className="text-lc-void" />
      <path d="M16 54h38" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-lc-cyan" />
    </svg>
  );
}

export const RaceForRealMark: React.FC<{ className?: string }> = ({ className = "h-10 w-10" }) => (
  <RaceMark className={className} />
);

/** The RACE FOR REAL player-facing wordmark. */
export const RaceForRealLogo: React.FC<RaceForRealLogoProps> = ({ variant = "full", size = "md", className = "" }) => {
  const s = SIZES[size];
  return (
    <div translate="no" dir="ltr" className={`inline-flex items-center select-none ${s.gap} ${className}`}>
      <RaceMark className={`${s.mark} shrink-0`} />
      <div className="flex flex-col justify-center">
        <span className={`${s.name} font-lc-display font-bold italic leading-none tracking-[0.08em] text-lc-chalk`}>
          RACE FOR REAL
        </span>
        {variant === "full" ? (
          <span className="mt-2 font-lc-mono text-[10px] font-bold tracking-[0.24em] text-lc-slate uppercase">
            BROWSER RACING
          </span>
        ) : null}
      </div>
    </div>
  );
};
