"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useContext, useState } from "react";
import { BookOpen, CalendarDays, Camera, CloudSun, LayoutDashboard, LogOut, Menu, MessageCircle, Sprout, X } from "lucide-react";
import { SiteAccount, SiteCopy } from "../layout/SiteShell";

export default function FarmerWorkspace({ children }) {
  const pathname = usePathname();
  const { account } = useContext(SiteAccount);
  if (!account || pathname === "/") return children;
  return <div className="farmer-workspace"><FarmerSidebar />{children}</div>;
}

function FarmerSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const text = useContext(SiteCopy);
  const { account, updateAccount } = useContext(SiteAccount);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const links = [
    ["/dashboard", text.dashboardNav, LayoutDashboard],
    ["/farms", text.sidebarFarm, Sprout],
    ["/crop-advisor", text.cropAdvisorNav, Sprout],
    ["/crop-detection", text.cropDetectionNav, Camera],
    ["/cultivation-guide", text.cultivationGuideNav, BookOpen],
    ["/assistant", text.aiAssistantNav, MessageCircle],
    ["/weather", text.weatherNav, CloudSun],
    ["/crops", text.sidebarCalendar, CalendarDays],
  ];

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutFailed(false);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sign-out" }),
      });
      if (!response.ok) throw new Error("Sign out failed");
      updateAccount(null);
      router.replace("/");
    } catch {
      setSignOutFailed(true);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <aside className="farmer-sidebar" data-open={open}>
      <div className="farmer-sidebar-brand">
        <span className="farmer-sidebar-mark" aria-hidden="true"><Image src="/images/kg-emblem.webp" alt="" width={40} height={40} unoptimized /></span>
        <strong>{text.brand}</strong>
        <button type="button" className="farmer-sidebar-toggle" aria-label={open ? text.closeMenu : text.openMenu} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <nav className="farmer-sidebar-nav" aria-label={text.dashboardNav}>
        {links.map(([href, label, Icon]) => (
          href === "/cultivation-guide" ? (
            <a key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setOpen(false)}>
              <Icon size={19} aria-hidden="true" /><span>{label}</span>
            </a>
          ) : (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setOpen(false)}>
              <Icon size={19} aria-hidden="true" /><span>{label}</span>
            </Link>
          )
        ))}
      </nav>
      <div className="farmer-sidebar-user">
        <Link href="/account" className="farmer-sidebar-profile">
          <span className="farmer-sidebar-avatar" aria-hidden="true">{account?.name?.trim()?.[0]?.toLocaleUpperCase() || "ক"}</span>
          <span><strong>{account?.name || text.account.title}</strong><small>{account?.email}</small></span>
        </Link>
        <button type="button" className="farmer-sidebar-signout" onClick={signOut} disabled={signingOut} aria-label={text.account.signOut} title={text.account.signOut}>
          <LogOut size={18} aria-hidden="true" />
          <span>{signingOut ? text.account.wait : text.account.signOut}</span>
        </button>
        {signOutFailed && <small role="alert">{text.account.unavailable}</small>}
      </div>
    </aside>
  );
}
