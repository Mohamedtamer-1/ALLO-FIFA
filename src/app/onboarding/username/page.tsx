import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UsernameForm } from "@/components/auth/UsernameForm";

export default function UsernameOnboardingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="font-display text-2xl">Pick Your Username</CardTitle>
          <CardDescription>
            This is how you&apos;ll appear on the leaderboard. Choose wisely!
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UsernameForm />
        </CardContent>
      </Card>
    </div>
  );
}
