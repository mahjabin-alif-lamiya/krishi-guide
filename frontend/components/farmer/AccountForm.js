"use client";

import Link from "next/link";
import { useContext, useState } from "react";
import { SiteAccount, SiteCopy } from "../layout/SiteShell";

export default function AccountForm() {
  const { account: text, farms } = useContext(SiteCopy);
  const { account, accountStatus, updateAccount } = useContext(SiteAccount);
  const [mode, setMode] = useState("sign-in");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const busy = pending || accountStatus === "loading";
  const message = notice || (accountStatus === "unavailable" ? "unavailable" : "");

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
  return (
    <section className="account-panel">
      <Link className="account-back" href="/"><span aria-hidden="true">←</span> {text.backHome}</Link>
      <h1>{account ? text.title : registering ? text.register : text.welcome}</h1>
      <p className="account-intro">{account ? account.name : text.intro}</p>
      {account && <Link className="primary-button mb-4" href="/farms">{farms.title}</Link>}
      <form onSubmit={submit} className="grid gap-3">
        {!account && registering &&
          <label>{text.name}<input className="control w-full" name="name" autoComplete="name" maxLength={80} required /></label>}
        {!account && <>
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
        </>}
        <button className={account ? "control w-fit" : "primary-button w-full justify-center"} disabled={busy} type="submit">
          {busy ? text.wait : account ? text.signOut : registering ? text.register : text.signIn}
        </button>
      </form>
      {message && <p className="mt-3" role="status">{text[message] ?? text.unavailable}</p>}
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
