import Image from "next/image";
import { cn } from "@/lib/utils";

interface TeamBadgeProps {
  name: string;
  code?: string | null;
  flagUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: { container: "h-6 w-6 text-xs", text: "text-xs" },
  md: { container: "h-8 w-8 text-sm", text: "text-sm" },
  lg: { container: "h-12 w-12 text-base", text: "text-base" },
};

export function TeamBadge({ name, code, flagUrl, size = "md", className }: TeamBadgeProps) {
  const s = sizes[size];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "relative flex items-center justify-center rounded-full overflow-hidden bg-pitch border border-white/10 font-bold text-trophy shrink-0",
          s.container
        )}
      >
        {flagUrl ? (
          <Image src={flagUrl} alt={name} fill className="object-cover" />
        ) : (
          <span>{code ?? name.slice(0, 3).toUpperCase()}</span>
        )}
      </div>
      <span className={cn("font-medium truncate", s.text)}>{name}</span>
    </div>
  );
}
