import { Copy, Download, Smartphone } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import {
  twoFactorBackupCodesRequest,
  twoFactorDisableRequest,
  twoFactorEnableRequest,
  twoFactorSetupRequest,
  twoFactorStatusRequest,
  type TwoFactorSetup,
  type TwoFactorStatus,
} from "../../api/twofa";
import { useToast } from "../../hooks/useToast";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { Input } from "../ui/Input";
import { PasswordInput } from "../ui/PasswordInput";

const card =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6";

const outlineBtn =
  "inline-flex items-center justify-center gap-2 rounded-full border-2 border-navy px-4 py-2 text-sm font-semibold text-navy transition hover:bg-brand-50 disabled:opacity-60 dark:border-brand-400 dark:text-brand-300 dark:hover:bg-brand-500/10";

type Stage = "idle" | "password" | "scan" | "codes" | "disable" | "regen";
type QrFn = (text: string, options?: { margin?: number; width?: number }) => Promise<string>;

// qrcode is loaded only when somebody actually sets up two-factor, so it stays out of the main bundle
async function makeQr(text: string): Promise<string> {
  const mod = (await import("qrcode")) as unknown as { toDataURL?: QrFn; default?: { toDataURL?: QrFn } };
  const fn = mod.toDataURL ?? mod.default?.toDataURL;
  if (!fn) throw new Error("QR code could not be created");
  return fn(text, { margin: 1, width: 192 });
}

export function TwoFactorCard() {
  const { showToast } = useToast();
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [qr, setQr] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setStatus(await twoFactorStatusRequest());
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function reset() {
    setStage("idle");
    setPassword("");
    setCode("");
    setSetup(null);
    setQr("");
    setCodes([]);
    setSaved(false);
    setError("");
  }

  function open(next: Stage) {
    setError("");
    setPassword("");
    setCode("");
    setStage(next);
  }

  async function run(action: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function startSetup(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const data = await twoFactorSetupRequest(password);
      setSetup(data);
      setQr(await makeQr(data.otpauthUri).catch(() => ""));
      setPassword("");
      setCode("");
      setStage("scan");
    });
  }

  function enable(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      setCodes(await twoFactorEnableRequest(code.trim()));
      setCode("");
      setStage("codes");
    });
  }

  function disable(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await twoFactorDisableRequest(password, code.trim());
      reset();
      await load();
      showToast("Two-factor authentication is off");
    });
  }

  function regenerate(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      setCodes(await twoFactorBackupCodesRequest(password, code.trim()));
      setPassword("");
      setCode("");
      setStage("codes");
    });
  }

  async function finish() {
    reset();
    await load();
    showToast("Two-factor authentication is on");
  }

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      showToast("Backup codes copied");
    } catch {
      showToast("Could not copy. Please download them instead.", "error");
    }
  }

  function downloadCodes() {
    const text = `PaySync backup codes\nEach code works once.\n\n${codes.join("\n")}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "paysync-backup-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  const enabled = status?.enabled ?? false;

  return (
    <div className={card}>
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
          <Smartphone className="h-5 w-5" />
        </span>
        <div className="flex-1">
          <h2 className="text-base font-bold text-navy dark:text-white">
            Two-factor authentication
            {status && (
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  enabled
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {enabled ? "On" : "Off"}
              </span>
            )}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Log in with a 6-digit code from an authenticator app (Google Authenticator, Authy) as well as your password.
          </p>
        </div>
      </div>

      <ErrorBanner message={error} />

      {!status && !error && <p className="text-sm text-slate-500 dark:text-slate-400">Loading…</p>}

      {status && stage === "idle" && !enabled && (
        <button type="button" onClick={() => open("password")} className={outlineBtn}>
          Turn on two-factor authentication
        </button>
      )}

      {status && stage === "idle" && enabled && (
        <div className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Backup codes left: <span className="font-semibold">{status.backupCodesLeft}</span>
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => open("regen")} className={outlineBtn}>
              New backup codes
            </button>
            <button type="button" onClick={() => open("disable")} className={outlineBtn}>
              Turn off
            </button>
          </div>
        </div>
      )}

      {stage === "password" && (
        <form onSubmit={startSetup} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">Enter your password to continue.</p>
          <PasswordInput
            label="Password"
            name="tfaPassword"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div className="flex gap-3">
            <Button type="submit" loading={busy}>
              Continue
            </Button>
            <button type="button" onClick={reset} className={outlineBtn}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {stage === "scan" && setup && (
        <form onSubmit={enable} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            1. Scan this QR code with your authenticator app. 2. Type the 6-digit code it shows.
          </p>
          {qr && (
            <img
              src={qr}
              alt="QR code to add PaySync to your authenticator app"
              width={192}
              height={192}
              className="rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700"
            />
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cannot scan? Enter this key in the app:{" "}
            <span className="select-all break-all font-mono text-slate-800 dark:text-slate-200">{setup.secret}</span>
          </p>
          <Input
            label="6-digit code"
            name="tfaCode"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <div className="flex gap-3">
            <Button type="submit" loading={busy}>
              Verify and turn on
            </Button>
            <button type="button" onClick={reset} className={outlineBtn}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {stage === "codes" && (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
            Save these backup codes now. They are shown only once, and each one works one time.
          </p>
          <ul className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 font-mono text-sm text-slate-900 dark:bg-slate-800/50 dark:text-white">
            {codes.map((c) => (
              <li key={c} className="select-all">
                {c}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => void copyCodes()} className={outlineBtn}>
              <Copy className="h-4 w-4" /> Copy
            </button>
            <button type="button" onClick={downloadCodes} className={outlineBtn}>
              <Download className="h-4 w-4" /> Download
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />I have saved my backup codes
          </label>
          <Button type="button" onClick={() => void finish()} disabled={!saved}>
            Done
          </Button>
        </div>
      )}

      {(stage === "disable" || stage === "regen") && (
        <form onSubmit={stage === "disable" ? disable : regenerate} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {stage === "disable"
              ? "To turn two-factor off, enter your password and a code (authenticator or backup)."
              : "New codes replace all old ones. Enter your password and a code (authenticator or backup)."}
          </p>
          <PasswordInput
            label="Password"
            name="tfaPassword"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Input
            label="Code"
            name="tfaCode"
            autoComplete="one-time-code"
            placeholder="123456 or backup code"
            maxLength={20}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <div className="flex gap-3">
            <Button type="submit" loading={busy}>
              {stage === "disable" ? "Turn off" : "Create new codes"}
            </Button>
            <button type="button" onClick={reset} className={outlineBtn}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
