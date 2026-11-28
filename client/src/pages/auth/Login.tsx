import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../../api/client";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { Input } from "../../components/ui/Input";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { useAuth } from "../../hooks/useAuth";

const linkClass =
  "font-semibold text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-300 dark:hover:text-brand-200";

export default function Login() {
  const { login, completeTwoFactorLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Set after the password step when the account has two-factor authentication on
  const [challenge, setChallenge] = useState("");
  const [code, setCode] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const outcome = await login({ email, password });
      if (outcome.twoFactorRequired) {
        setChallenge(outcome.challengeToken);
        setPassword("");
        setCode("");
        return;
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCode(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await completeTwoFactorLogin(challenge, code.trim());
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function backToPassword() {
    setChallenge("");
    setCode("");
    setError("");
  }

  if (challenge) {
    return (
      <AuthLayout
        title="Two-step verification"
        subtitle="Enter the 6-digit code from your authenticator app, or one of your backup codes."
        footer={
          <button type="button" onClick={backToPassword} className={linkClass}>
            Back to log in
          </button>
        }
      >
        <form onSubmit={handleCode} className="space-y-4">
          <ErrorBanner message={error} />
          <Input
            label="Authentication code"
            name="code"
            autoComplete="one-time-code"
            placeholder="123456 or backup code"
            maxLength={20}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            autoFocus
          />
          <Button type="submit" loading={submitting}>
            Verify and log in
          </Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to manage your wallet and expenses."
      footer={
        <>
          New to PaySync?{" "}
          <Link to="/signup" className={linkClass}>
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} />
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
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="text-right">
          <Link to="/forgot-password" className={linkClass + " text-sm"}>
            Forgot password?
          </Link>
        </div>
        <Button type="submit" loading={submitting}>
          Log in
        </Button>
      </form>
    </AuthLayout>
  );
}
