"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Check, X, Loader2 } from "lucide-react";
import { USERNAME_REGEX } from "@/lib/constants";

export function UsernameForm() {
  const router = useRouter();
  const { update } = useSession();
  const [username, setUsername] = useState("");
  const [checking, setChecking] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function checkAvailability(value: string) {
    if (value.length < 3 || !USERNAME_REGEX.test(value)) {
      setAvailable(null);
      return;
    }
    setChecking(true);
    setError("");
    try {
      const res = await fetch(`/api/users/username?username=${encodeURIComponent(value)}`);
      const data = await res.json();
      if (!res.ok) {
        setAvailable(null);
        setError(data.error ?? "Could not check username availability");
        return;
      }
      setAvailable(data.available);
      if (!data.available && data.reason) {
        setError(
          data.reason === "Reserved"
            ? "This username is reserved"
            : data.reason === "Invalid format"
              ? "Use 3-20 letters, numbers, or underscores only"
              : "Username is already taken"
        );
      }
    } catch {
      setAvailable(null);
      setError("Could not check username. You can still try to continue.");
    } finally {
      setChecking(false);
    }
  }

  function handleChange(value: string) {
    const cleaned = value.replace(/[^a-zA-Z0-9_]/g, "");
    setUsername(cleaned);
    setError("");
    setAvailable(null);
    if (cleaned.length >= 3) {
      checkAvailability(cleaned);
    }
  }

  const isValidFormat = username.length >= 3 && USERNAME_REGEX.test(username);
  const canSubmit = isValidFormat && available !== false && !checking;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/users/username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to set username");
        return;
      }
      await update();
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="username">Choose your username</Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">@</span>
          <Input
            id="username"
            value={username}
            onChange={(e) => handleChange(e.target.value)}
            className="pl-8 pr-10"
            placeholder="your_username"
            minLength={3}
            maxLength={20}
            required
            autoComplete="off"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {checking && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
            {!checking && available === true && <Check className="h-4 w-4 text-success" />}
            {!checking && available === false && <X className="h-4 w-4 text-live" />}
          </div>
        </div>
        <p className="text-xs text-muted">3-20 characters, letters, numbers, and underscores only</p>
        {available === true && (
          <p className="text-xs text-success">@{username} is available!</p>
        )}
      </div>

      {error && <p className="text-sm text-live">{error}</p>}

      <Button type="submit" className="w-full" disabled={submitting || !canSubmit}>
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : checking ? (
          "Checking..."
        ) : (
          "Continue to Dashboard"
        )}
      </Button>
    </form>
  );
}
