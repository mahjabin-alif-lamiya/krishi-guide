"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut, Sprout, UserRound } from "lucide-react";
import { useContext, useState } from "react";
import { SiteAccount, SiteCopy } from "../layout/SiteShell";

export default function AccountForm({ googleEnabled, googleFailed }) {
  const shell = useContext(SiteCopy);
  const { account: text, farms, brand } = shell;
  const { account, accountStatus, updateAccount } = useContext(SiteAccount);
  const router = useRouter();
  const [mode, setMode] = useState("sign-in");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState(googleFailed ? "googleFailed" : "");
  const [showPassword, setShowPassword] = useState(false);

  const busy = pending || accountStatus === "loading";
  const showGoogleButton = !account || (googleEnabled && !account.googleLinked);
  const message = notice === "googleFailed" && !googleEnabled ? "googleUnavailable"
    : notice || (accountStatus === "unavailable" ? "unavailable" : "");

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
          callbackURL: account ? "/account" : "/farms",
          errorCallbackURL: "/account?google=failed",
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
        setShowPassword(false);
        if (!data.account) setMode("sign-in");
        form.reset();
        if (data.account) router.replace("/farms");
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
        <Link className="profile-farms" href="/farms">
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
    <section className="account-panel">
      <p className="account-brand">
        <Image src="/images/kg-emblem.webp" alt="" width={40} height={40} unoptimized />
        {brand}
      </p>
      <h1>{registering ? text.register : text.welcome}</h1>
      <p className="account-intro">{text.intro}</p>
      <form onSubmit={submit} className="grid gap-3">
        {registering &&
          <label>{text.name}<input className="control w-full" name="name" autoComplete="name" maxLength={80} required /></label>}
        <>
          <label>{text.email}<input className="control w-full" name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <div className="account-password">
            <label htmlFor="account-password">{text.password}</label>
            <div className="account-password-field">
              <input id="account-password" className="control w-full" name="password" type={showPassword ? "text" : "password"} autoComplete={registering ? "new-password" : "current-password"} minLength={8} maxLength={128} required />
              <button className="account-visibility" type="button" aria-controls="account-password" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? text.hidePassword : text.showPassword}
              </button>
            </div>
          </div>
        </>
        <button className="primary-button w-full justify-center" disabled={busy} type="submit">
          {busy ? text.wait : registering ? text.register : text.signIn}
        </button>
      </form>
      <div className="account-divider" aria-hidden="true">{text.or}</div>
      <button type="button" className="control google-account-button"
        disabled={busy || !googleEnabled} onClick={signInWithGoogle}>
        <Image src="/images/google-g.png" alt="" width={200} height={204} unoptimized />
        {text.googleSignIn}
      </button>
      {(message || (!account && !googleEnabled)) && (
        <p className="mt-3" role="status">{text[message || "googleUnavailable"] ?? text.unavailable}</p>
      )}
      {!account && (
        <p className="account-switch-row">
          {registering ? text.haveAccount : text.newAccount}{" "}
          <button type="button" className="account-switch" disabled={busy} onClick={() => {
            setMode(registering ? "sign-in" : "register");
            setShowPassword(false);
            setNotice("");
          }}>{registering ? text.signIn : text.register}</button>
        </p>
      )}
    </section>
  );
}
