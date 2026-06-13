"use client";

import { useEffect, useState } from "react";
import { formatCountdown, getTimeUntilLock, isPredictionLocked } from "@/lib/predictions";
import { Badge } from "@/components/ui/badge";
import { Lock, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface CountdownTimerProps {
  kickoffAt: string | Date;
  status?: string;
  className?: string;
}

export function CountdownTimer({ kickoffAt, status = "scheduled", className }: CountdownTimerProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const msUntilLock = getTimeUntilLock(kickoffAt, now);
  const locked = isPredictionLocked(kickoffAt, status, now);
  const urgent = !locked && msUntilLock < 5 * 60 * 1000;

  if (locked) {
    return (
      <Badge variant="locked" className={cn("gap-1", className)}>
        <Lock className="h-3 w-3" />
        Locked
      </Badge>
    );
  }

  return (
    <Badge
      variant={urgent ? "locked" : "electric"}
      className={cn("gap-1 font-mono", urgent && "animate-pulse", className)}
    >
      <Clock className="h-3 w-3" />
      {formatCountdown(msUntilLock)}
    </Badge>
  );
}
