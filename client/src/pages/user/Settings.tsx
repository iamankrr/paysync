import { KeyRound, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { changePasswordRequest, logoutAllRequest, updateProfileRequest } from "../../api/account";
import { getErrorMessage } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { TwoFactorCard } from "../../components/account/TwoFactorCard";
import { PinCard } from "../../components/account/PinCard";
import { ActivityCard } from "../../components/account/ActivityCard";
import { NotificationPrefsCard } from "../../components/account/NotificationPrefsCard";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";

const card =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6";

// AuthProvider is event par /me dobara laata hai, taaki navbar ka naam turant badle
const refreshUser = () => window.dispatchEvent(new Event("paysync:user-updated"));

function SectionTitle({ icon: Icon, title, note }: { icon: typeof UserRound; title: string; note: string }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <h2 className="text-base font-bold text-navy dark:text-white">{title}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{note}</p>
      </div>
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">
      {message}
    </div>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [signingOut, setSigningOut] = useState(false);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileError("");
    setSavingProfile(true);
    try {
      await updateProfileRequest({ name, phone });
      refreshUser();
      showToast("Profile updated");
    } catch (err) {
      setProfileError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPwError("");
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match");
      return;
    }
    setSavingPw(true);
    try {
      await changePasswordRequest({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password changed. Other devices were signed out.");
    } catch (err) {
      setPwError(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  }

  async function signOutEverywhere() {
    if (!window.confirm("Sign out of all other devices? You will stay signed in here.")) return;
    setSigningOut(true);
    try {
      await logoutAllRequest();
      showToast("Signed out of all other devices");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Profile &amp; Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage your details and account security.</p>
      </div>

      <form onSubmit={saveProfile} className={`${card} space-y-4`}>
        <SectionTitle icon={UserRound} title="Profile" note="Your name and mobile number." />
        <ErrorBox message={profileError} />
        <Input label="Full name" name="name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input
          label="Mobile number (optional)"
          name="phone"
          inputMode="numeric"
          placeholder="10-digit mobile number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <div className="grid gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Email (cannot be changed)</p>
            <p className="break-all font-medium text-slate-900 dark:text-white">{user?.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Account type</p>
            <p className="font-medium text-slate-900 dark:text-white">{user?.role}</p>
          </div>
        </div>
        <Button type="submit" loading={savingProfile}>
          Save profile
        </Button>
      </form>

      <form onSubmit={savePassword} className={`${card} space-y-4`}>
        <SectionTitle icon={KeyRound} title="Change password" note="Use at least 8 characters with a letter and a number." />
        <ErrorBox message={pwError} />
        <PasswordInput
          label="Current password"
          name="currentPassword"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
        <PasswordInput
          label="New password"
          name="newPassword"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <PasswordInput
          label="Confirm new password"
          name="confirmPassword"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <Button type="submit" loading={savingPw}>
          Update password
        </Button>
      </form>

      <PinCard />
      <NotificationPrefsCard />
      <ActivityCard />
      <TwoFactorCard />

      <div className={card}>
        <SectionTitle
          icon={ShieldCheck}
          title="Sessions"
          note="Lost a phone or used a shared computer? Sign out every other device in one click."
        />
        <button
          onClick={() => void signOutEverywhere()}
          disabled={signingOut}
          className="inline-flex items-center gap-2 rounded-full border-2 border-navy px-4 py-2 text-sm font-semibold text-navy transition hover:bg-brand-50 disabled:opacity-60 dark:border-brand-400 dark:text-brand-300 dark:hover:bg-brand-500/10"
        >
          <LogOut className="h-4 w-4" />
          {signingOut ? "Signing out..." : "Sign out of all other devices"}
        </button>
      </div>
    </div>
  );
}
