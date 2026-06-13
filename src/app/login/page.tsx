import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Trophy } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Trophy className="h-12 w-12 text-trophy" />
          </div>
          <CardTitle className="font-display text-2xl">
            Welcome to <span className="text-trophy">Allo FIFA</span>
          </CardTitle>
          <CardDescription>
            Sign in with Google to start predicting the 2026 World Cup
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <GoogleSignInButton />
          <p className="text-xs text-center text-muted">
            By signing in, you agree to our prediction rules.{" "}
            <Link href="/rules" className="text-electric hover:underline">
              Learn more
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
