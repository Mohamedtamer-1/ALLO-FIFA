import Link from "next/link";
import { Trophy } from "lucide-react";

export function AppFooter() {
  return (
    <footer className="border-t border-white/10 py-8 mt-auto">
      <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-trophy" />
          <span>
            Allo FIFA — 2026 World Cup Predictions
          </span>
        </div>
        <div className="flex gap-4">
          <Link href="/rules" className="hover:text-line transition-colors">
            Scoring Rules
          </Link>
        </div>
      </div>
    </footer>
  );
}
