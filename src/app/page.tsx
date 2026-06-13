import Link from "next/link";
import { Trophy, Target, Medal, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) {
    redirect(session.user.needsUsername ? "/onboarding/username" : "/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-7 w-7 text-trophy" />
          <span className="font-display text-xl font-bold">
            Allo <span className="text-trophy">FIFA</span>
          </span>
        </div>
        <Button asChild variant="outline">
          <Link href="/login">Sign In</Link>
        </Button>
      </header>

      <main className="flex-1">
        <section className="container mx-auto px-4 py-20 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-electric mb-8">
            <Zap className="h-4 w-4" />
            2026 FIFA World Cup — 48 Teams
          </div>

          <h1 className="font-display text-5xl md:text-7xl font-bold mb-6 leading-tight">
            Predict. Compete.
            <br />
            <span className="text-gradient">Win Glory.</span>
          </h1>

          <p className="text-lg text-muted max-w-2xl mx-auto mb-10">
            The ultimate real-time prediction platform for the 2026 World Cup. Predict scores,
            goalscorers, assists, clean sheets, and the full tournament bracket. Climb the global
            leaderboard.
          </p>

          <Button asChild size="lg" className="text-lg px-10">
            <Link href="/login">Get Started — It&apos;s Free</Link>
          </Button>
        </section>

        <section className="container mx-auto px-4 py-16 grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Target,
              title: "Match Predictions",
              desc: "Predict winners, exact scores, goalscorers, assists, and clean sheets before the 30-minute lock.",
            },
            {
              icon: Trophy,
              title: "Tournament Bracket",
              desc: "Pick group qualifiers, Round of 32, Round of 16, quarters, semis, and finalists.",
            },
            {
              icon: Medal,
              title: "Live Leaderboard",
              desc: "Earn points automatically after each match. Real-time rankings updated instantly.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass rounded-xl p-6">
              <Icon className="h-8 w-8 text-trophy mb-4" />
              <h3 className="font-display text-lg font-bold mb-2">{title}</h3>
              <p className="text-sm text-muted">{desc}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-white/10 py-8 text-center text-sm text-muted">
        <Link href="/rules" className="hover:text-line">
          Scoring Rules
        </Link>
      </footer>
    </div>
  );
}
