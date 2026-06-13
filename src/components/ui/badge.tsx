import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-trophy/20 text-trophy border border-trophy/30",
        live: "bg-live/20 text-live border border-live/30 animate-pulse-live",
        locked: "bg-lock/20 text-lock border border-lock/30",
        success: "bg-success/20 text-success border border-success/30",
        outline: "border border-white/20 text-muted",
        electric: "bg-electric/20 text-electric border border-electric/30",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
