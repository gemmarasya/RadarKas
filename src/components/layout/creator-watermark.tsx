import { cn } from "@/lib/utils";

interface CreatorWatermarkProps {
  inverted?: boolean;
  className?: string;
}

export function CreatorWatermark({
  inverted = false,
  className,
}: CreatorWatermarkProps) {
  const linkClass = cn(
    "underline-offset-2 transition-colors focus-visible:outline-none focus-visible:underline rounded-sm",
    inverted
      ? "hover:text-white focus-visible:text-white"
      : "hover:text-[#1F2D28] focus-visible:text-[#1F2D28]"
  );

  return (
    <p
      className={cn(
        "font-mono text-[11px] leading-relaxed tracking-tight select-none",
        inverted ? "text-white/65" : "text-[#5C6B65]",
        className
      )}
    >
      {"</ "}
      <a
        href="https://gemma-r.vercel.app/"
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        Gm.dev
      </a>
      {" × "}
      <a
        href="https://restehcode.vercel.app/"
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        resteh.code
      </a>
      {" >"}
    </p>
  );
}
