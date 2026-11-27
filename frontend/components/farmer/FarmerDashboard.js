"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useContext, useEffect, useMemo } from "react";
import { ArrowRight, CalendarDays, Camera, CheckCircle2, CircleDashed, Sprout, Tractor } from "lucide-react";
import { SiteAccount, SiteCopy } from "../layout/SiteShell";
import useFarmSync from "../../hooks/useFarmSync";
import { emptyFarmData, farmView } from "../../../src/lib/resilient/farmQueue";
import { dashboardCopy } from "../../lib/dashboardCopy";

export default function FarmerDashboard() {
  const site = useContext(SiteCopy);
  const { account, accountStatus } = useContext(SiteAccount);
  const router = useRouter();
  const language = site.home === "Home" ? "en" : "bn";
  const text = dashboardCopy[language];
  const sync = useFarmSync(account?.id, Boolean(account?.id));
  const data = sync.data ?? emptyFarmData();
  const { farms, tasks } = farmView(data);
  const allTasks = useMemo(() => Object.values(tasks).flat(), [tasks]);
  const openTasks = allTasks.filter((task) => !["done", "skipped"].includes(task.status));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekLater = new Date(today);
  weekLater.setDate(weekLater.getDate() + 7);
  const upcoming = openTasks.filter((task) => {
    const due = new Date(`${task.due}T00:00:00`);
    return !Number.isNaN(due.getTime()) && due >= today && due <= weekLater;
  });

  useEffect(() => {
    if (accountStatus !== "loading" && !account) router.replace("/account");
  }, [account, accountStatus, router]);

  if (!account) return <main id="main-content" className="farmer-dashboard-page" role="status">{text.loading}</main>;

  const cards = [
    { href: "/farms", title: text.myFarm, body: text.myFarmBody, icon: Sprout, tone: "green" },
    { href: "/crop-advisor", title: text.advisor, body: text.advisorBody, icon: Tractor, tone: "amber" },
    { href: "/crop-detection", title: text.detection, body: text.detectionBody, icon: Camera, tone: "blue" },
    { href: "/crops", title: text.calendar, body: text.calendarBody, icon: CalendarDays, tone: "violet" },
  ];

  return (
    <main id="main-content" className="farmer-dashboard-page">
      <div className="farmer-dashboard-heading">
        <div><p className="farmer-dashboard-kicker">{site.dashboardNav}</p><h1>{text.welcome}, {account.name?.split(" ")[0]}</h1><p>{text.intro}</p></div>
        <Link href="/farms" className="primary-button"><Sprout size={18} aria-hidden="true" />{text.addFarm}</Link>
      </div>

      {(sync.status === "syncing" || sync.status === "offline") && (
        <p className="farmer-dashboard-status" role="status"><CircleDashed size={16} aria-hidden="true" />{sync.status === "offline" ? text.offline : text.sync}</p>
      )}

      <section className="farmer-dashboard-metrics" aria-label={site.dashboardNav}>
        <article className="farmer-metric-card tone-green"><span className="farmer-metric-icon"><Sprout size={20} /></span><p>{text.farms}</p><strong>{farms.length}</strong><small>{text.farmsHint}</small></article>
        <article className="farmer-metric-card tone-amber"><span className="farmer-metric-icon"><CheckCircle2 size={20} /></span><p>{text.tasks}</p><strong>{openTasks.length}</strong><small>{text.tasksHint}</small></article>
        <article className="farmer-metric-card tone-blue"><span className="farmer-metric-icon"><CalendarDays size={20} /></span><p>{text.upcoming}</p><strong>{upcoming.length}</strong><small>{text.upcomingHint}</small></article>
      </section>

      {!farms.length && sync.data && <section className="farmer-dashboard-empty"><div className="farmer-empty-icon"><Sprout size={24} /></div><h2>{text.emptyTitle}</h2><p>{text.emptyBody}</p><Link href="/farms" className="primary-button">{text.addFarm}<ArrowRight size={18} /></Link></section>}

      <section className="farmer-dashboard-tools" aria-label={site.navigation}>
        {cards.map(({ href, title, body, icon: Icon, tone }) => <Link className="farmer-dashboard-tool" href={href} key={href}>
          <span className={`farmer-tool-icon tone-${tone}`}><Icon size={22} aria-hidden="true" /></span>
          <span className="farmer-tool-copy"><strong>{title}</strong><small>{body}</small></span>
          <ArrowRight className="farmer-tool-arrow" size={18} aria-hidden="true" />
        </Link>)}
      </section>
    </main>
  );
}
