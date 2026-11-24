import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { forgotPasswordRequest } from "../../api/account";
import { getErrorMessage } from "../../api/client";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ message: string; devResetLink?: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      setDone(await forgotPasswordRequest(email));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  // Dev link http://localhost:5173/reset-password?token=... hota hai: sirf path+query chahiye
  const devPath = done?.devResetLink ? new URL(done.devResetLink).pathname + new URL(done.devResetLink).search : null;

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a reset link."
      footer={
        <Link to="/login" className="font-medium text-brand-400 hover:text-brand-300">
          Back to log in
        </Link>
      }
    >
      {done ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-brand-400/30 bg-brand-500/10 px-3 py-3 text-sm text-brand-200">{done.message}</div>
          {devPath && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-3 text-sm text-amber-200">
              <p className="font-semibold">Development mode</p>
              <p className="mt-1">Email sending is not configured yet, so the reset link is shown here:</p>
              <Link to={devPath} className="mt-2 inline-block font-semibold text-brand-300 underline">
                Open reset link
              </Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</div>
          )}
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" loading={submitting}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
