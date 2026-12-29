import { cn } from "@/lib/utils";

export function RadarLogo({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          inverted
            ? "bg-white/15 text-white"
            : "bg-[#1E6F5C]/10 text-[#1E6F5C]"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeOpacity="0.45"
          />
          <circle
            cx="12"
            cy="12"
            r="5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeOpacity="0.75"
          />
          <path
            d="M12 12L17.5 6.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="12" r="1.75" fill="currentColor" />
        </svg>
      </div>
      <div className="min-w-0">
        <span
          className={cn(
            "block text-base font-bold tracking-tight",
            inverted ? "text-white" : "text-[#1F2D28]"
          )}
        >
          RadarKas
        </span>
        <span
          className={cn(
            "block text-[10px] font-medium",
            inverted ? "text-white/70" : "text-[#5C6B65]"
          )}
        >
          Keuangan Pribadi
        </span>
      </div>
    </div>
  );
}
