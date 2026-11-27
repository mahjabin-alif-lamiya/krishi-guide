"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, LogOut, Mail, Sprout, UserRound } from "lucide-react";
import { useContext, useState } from "react";
import { SiteAccount, SiteCopy } from "../layout/SiteShell";
import { cropPlanLink } from "../../../src/lib/cropPlan";

function PasswordField({ name, label, placeholder, autoComplete, text }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      <span className="auth-input">
        <LockKeyhole aria-hidden="true" size={17} />
        <input id={name} name={name} className="control" type={visible ? "text" : "password"}
          placeholder={placeholder} autoComplete={autoComplete} minLength={8} maxLength={128} required />
        <button type="button" aria-label={visible ? text.hidePassword : text.showPassword}
          aria-pressed={visible} aria-controls={name} onClick={() => setVisible(!visible)}>
          <Icon size={18} aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}

export default function AccountForm({ crop, googleEnabled, googleFailed }) {
  const shell = useContext(SiteCopy);
  const { account: text, farms, brand } = shell;
  const { account, accountStatus, updateAccount } = useContext(SiteAccount);
  const router = useRouter();
  const [mode, setMode] = useState("sign-in");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState(googleFailed ? "googleFailed" : "");

  const busy = pending || accountStatus === "loading";
  const farmsUrl = cropPlanLink("/farms", crop);
  const showGoogleButton = !account || (googleEnabled && !account.googleLinked);
  const message = notice === "googleFailed" && !googleEnabled ? "googleUnavailable"
    : notice || (accountStatus === "unavailable" ? "unavailable" : "");
  const formMessage = (message === "passwordMismatch" ? "" : message) || (!googleEnabled ? "googleUnavailable" : "");

  async function signInWithGoogle() {
    if (busy || !googleEnabled) return;
    setPending(true);
    setNotice("");
    try {
      const endpoint = account ? "/api/auth/link-social" : "/api/auth/sign-in/social";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "google",
          disableRedirect: true,
          callbackURL: account ? cropPlanLink("/account", crop) : crop ? farmsUrl : "/dashboard",
          errorCallbackURL: crop ? `/account?google=failed&crop=${crop}` : "/account?google=failed",
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error("Google sign-in could not start");
      window.location.assign(data.url);
    } catch {
      setNotice("googleFailed");
      setPending(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    if (mode === "register" && !account && fields.confirmPassword !== fields.password) {
      setNotice("passwordMismatch");
      form.elements.confirmPassword.focus();
      return;
    }
    delete fields.confirmPassword;
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, action: account ? "sign-out" : mode }),
      });
      const data = await response.json();
      if (response.ok) {
        updateAccount(data.account);
        if (!data.account) setMode("sign-in");
        form.reset();
        if (data.account) router.replace(crop ? farmsUrl : "/dashboard");
      } else {
        setNotice(data.code);
      }
    } catch {
      setNotice("unavailable");
    } finally {
      setPending(false);
    }
  }

  const registering = mode === "register";
  if (account) {
    return (
      <section className="account-panel profile-panel">
        <div className="profile-heading">
          <span className="profile-avatar" aria-hidden="true"><UserRound size={24} /></span>
          <div>
            <h1>{text.title}</h1>
            <p>{account.name}</p>
            <p className="profile-email">{account.email}</p>
          </div>
        </div>
        <Link className="profile-farms" href={farmsUrl}>
          <Sprout size={20} aria-hidden="true" />
          <span>{farms.title}</span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
        <div className="profile-actions">
          {account.googleLinked && (
            <span className="profile-google">
              <Image src="/images/google-g.png" alt="" width={200} height={204} unoptimized />
              {text.googleConnected}
            </span>
          )}
          {showGoogleButton && (
            <button type="button" className="control profile-google" disabled={busy} onClick={signInWithGoogle}>
              <Image src="/images/google-g.png" alt="" width={200} height={204} unoptimized />
              {text.googleLink}
            </button>
          )}
          <form onSubmit={submit}>
            <button type="submit" className="control" disabled={busy}>
              <LogOut size={16} aria-hidden="true" />
              {pending ? text.wait : text.signOut}
            </button>
          </form>
        </div>
        {message && <p className="mt-3" role="status">{text[message] ?? text.unavailable}</p>}
      </section>
    );
  }

  return (
    <section className="account-panel auth-panel" aria-labelledby="auth-title">
      <div className="auth-content">
        <p className="auth-brand">
          <Image src="/images/kg-emblem.webp" alt="" width={40} height={40} unoptimized />
          {brand}
        </p>
        <h1 id="auth-title">{registering ? text.registerTitle : text.welcome}</h1>
        <p className="account-intro">{registering ? text.registerIntro : text.intro}</p>
        <form onSubmit={submit} key={mode} className="auth-form">
          {registering &&
            <label className="auth-field">{text.name}<span className="auth-input">
              <UserRound aria-hidden="true" size={17} />
              <input className="control" name="name" autoComplete="name" maxLength={80} required />
            </span></label>}
          <label className="auth-field">{text.email}<span className="auth-input">
            <Mail aria-hidden="true" size={17} />
            <input className="control" name="email" type="email" autoComplete="email" maxLength={254} required />
          </span></label>
          <div className={registering ? "auth-passwords" : undefined}>
            <PasswordField name="password" label={text.password} placeholder={registering ? text.passwordHint : undefined}
              text={text} autoComplete={registering ? "new-password" : "current-password"} />
            {registering && <PasswordField name="confirmPassword" label={text.confirmPassword}
              text={text} autoComplete="new-password" />}
          </div>
          {notice === "passwordMismatch" && <p role="alert" className="auth-notice">{text.passwordMismatch}</p>}
          <button className="primary-button w-full justify-center" disabled={busy} type="submit">
            {busy ? text.wait : registering ? text.register : text.signIn}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
        <div className="account-divider" aria-hidden="true">{text.or}</div>
        <button type="button" className="control google-account-button"
          disabled={busy || !googleEnabled} onClick={signInWithGoogle}>
          <Image src="/images/google-g.png" alt="" width={200} height={204} unoptimized />
          {text.googleSignIn}
        </button>
        {formMessage && (
          <p className="mt-3" role="status">{text[formMessage] ?? text.unavailable}</p>
        )}
        {!account && (
          <p className="account-switch-row">
            {registering ? text.haveAccount : text.newAccount}{" "}
            <button type="button" className="account-switch" disabled={busy} onClick={() => {
              setMode(registering ? "sign-in" : "register");
              setNotice("");
            }}>{registering ? text.signIn : text.register}</button>
          </p>
        )}
      </div>
    </section>
  );
}
