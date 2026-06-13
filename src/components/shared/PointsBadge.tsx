import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PointsBadgeProps {
  points: number;
  className?: string;
}

export function PointsBadge({ points, className }: PointsBadgeProps) {
  if (points === 0) {
    return (
      <Badge variant="outline" className={className}>
        0 pts
      </Badge>
    );
  }

  return (
    <Badge variant="success" className={cn("font-mono font-bold", className)}>
      +{points} pts
    </Badge>
  );
}
