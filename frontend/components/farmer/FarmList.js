"use client";

import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { cropPlanLink, planCropName } from "../../../src/lib/cropPlan";
import { SiteAccount, SiteCopy } from "../layout/SiteShell";
import FarmTasks from "./FarmTasks";
import useFarmSync, { offlineOwnerKey } from "../../hooks/useFarmSync";
import { emptyFarmData, farmView } from "../../../src/lib/resilient/farmQueue";

export default function FarmList({ crop }) {
  const { farms: text, tasks: taskText, advisor, farmSync: syncText } = useContext(SiteCopy);
  const { account, accountStatus } = useContext(SiteAccount);
  const cropName = planCropName(advisor, crop);
  const [offlineOwner, setOfflineOwner] = useState(null);
  const [editing, setEditing] = useState(null);
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [saving, setSaving] = useState(false);
  const owner = account?.id ?? (accountStatus === "unavailable" ? offlineOwner : null);
  const sync = useFarmSync(owner, Boolean(account?.id));
  const data = sync.data ?? emptyFarmData();
  const { farms, tasks } = farmView(data);
  const blocked = data.queue[0]?.failure ? data.queue[0] : null;
  const pending = !sync.data || saving;
  const displayedStatus = blocked ? (blocked.failure === "conflict" ? "conflict" : "failed")
    : sync.status === "synced" && data.queue.length ? "queued" : sync.status;

  useEffect(() => {
    function readOfflineOwner() {
      try {
        setOfflineOwner(navigator.onLine ? null : localStorage.getItem(offlineOwnerKey));
      } catch {
        setOfflineOwner(null);
      }
    }
    readOfflineOwner();
    window.addEventListener("offline", readOfflineOwner);
    window.addEventListener("online", readOfflineOwner);
    window.addEventListener("storage", readOfflineOwner);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/farm-offline.js").catch(() => {});
    return () => {
      window.removeEventListener("offline", readOfflineOwner);
      window.removeEventListener("online", readOfflineOwner);
      window.removeEventListener("storage", readOfflineOwner);
    };
  }, []);

  async function change(input, form) {
    if (pending) return;
    setSaving(true);
    try {
      if (await sync.enqueue("farms", input)) {
        if (input.action === "remove" && selectedFarm === input.id) setSelectedFarm(null);
        setEditing(null);
        form?.reset();
      }
    } finally {
      setSaving(false);
    }
  }

  function describe(input) {
    if (!input) return syncText.missing;
    if (input.action === "remove") return text.remove;
    if (input.name) return [input.name, input.district, input.areaAcres].filter((value) => value != null).join(" · ");
    if (input.title) return [input.title, input.due, taskText.states[input.status]].filter(Boolean).join(" · ");
    return taskText.states[input.status] ?? syncText.missing;
  }

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const area = fields.get("areaAcres");
    const id = editing?.id ?? crypto.randomUUID().replaceAll("-", "").slice(0, 24);
    change({ action: editing ? "edit" : "create", id, revision: editing?.revision,
      name: fields.get("name"), district: fields.get("district"), areaAcres: area === "" ? null : Number(area) }, form);
  }

  const taskFarm = farms.find((farm) => farm.id === selectedFarm);

  return (
    <section className="farmer-farm-page">
      <header className="farmer-farm-heading">
        <p className="farmer-farm-kicker">{text.kicker}</p>
        <h1>{text.title}</h1>
        <p>{text.intro}</p>
      </header>
      {cropName && <p className="farmer-farm-context">{advisor.planContext} <strong>{cropName}</strong></p>}
      {cropName && owner && !pending && <p className="farmer-farm-context-note">{advisor.chooseFarm}</p>}
      {!owner && accountStatus === "loading" ? <p role="status">{syncText.loading}</p> : !owner ? (
        <Link href={cropPlanLink("/account", cropName ? crop : null)} className="primary-button mt-4">{text.signIn}</Link>
      ) : (
        <>
          <p className={`farmer-farm-sync is-${displayedStatus}`} role="status">{syncText[displayedStatus]} {data.queue.length > 0 && `(${data.queue.length})`}</p>
          {(sync.status === "signIn" || sync.status === "failed" || data.queue.length > 0) && !blocked && (
            <button type="button" className="control" onClick={sync.sync} disabled={!account?.id || sync.status === "syncing"}>
              {syncText.retry}
            </button>
          )}
          {sync.status === "signIn" && <Link className="control" href="/account">{text.signIn}</Link>}
          {blocked && (
            <div className="service-card my-3" role="alert">
              <p>{syncText.yours} <strong>{describe(blocked.input)}</strong></p>
              {blocked.failure === "conflict" && <p>{syncText.server} <strong>{describe(blocked.current)}</strong></p>}
              <button className="control mt-2" type="button" onClick={() => sync.keepServer(blocked)}>{syncText.keepServer}</button>
            </div>
          )}
          {data.archive.length > 0 && (
            <details className="my-3">
              <summary>{syncText.drafts} ({data.archive.length})</summary>
              <ul>{data.archive.map((item) => <li key={item.operation}>{describe(item.input)}</li>)}</ul>
            </details>
          )}
          <form key={editing?.id ?? "new"} onSubmit={submit} className="farmer-farm-form">
            <label>{text.name}<input className="control" name="name" defaultValue={editing?.name} placeholder={text.namePlaceholder} required maxLength={80} /></label>
            <label>{text.district}<input className="control" name="district" defaultValue={editing?.district} placeholder={text.districtPlaceholder} required maxLength={80} /></label>
            <label>{text.area}<input className="control" name="areaAcres" type="number" min="0.001" max="1000" step="0.001" defaultValue={editing?.areaAcres ?? ""} placeholder={text.areaPlaceholder} /></label>
            <div className="farmer-farm-actions">
              <button className="primary-button" type="submit" disabled={pending}>{editing ? text.save : text.add}</button>
              {editing && <button type="button" className="control" onClick={() => setEditing(null)}>{text.cancel}</button>}
            </div>
          </form>
          {!pending && !farms.length && <p className="farmer-farm-empty">{text.empty}</p>}
          <ul className="farmer-farm-grid">
            {farms.map((farm) => (
              <li className="farmer-farm-card" key={farm.id}>
                <h2>{farm.name}</h2>
                <p>{farm.district}{farm.areaAcres !== null && ` · ${farm.areaAcres} ${text.acres}`}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="control" disabled={pending} onClick={() => setSelectedFarm(farm.id)}>{text.tasks}</button>
                  <button type="button" className="control" disabled={pending} onClick={() => setEditing(farm)}>{text.edit}</button>
                  <button type="button" className="control" disabled={pending || !account?.id || displayedStatus !== "synced" || data.queue.length > 0 || !farm.updatedAt} onClick={() => {
                    if (window.confirm(text.confirm)) change({ action: "remove", id: farm.id, updatedAt: farm.updatedAt });
                  }}>{text.remove}</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {taskFarm && (
        <FarmTasks key={`${taskFarm.id}:${cropName ?? ""}`} farm={taskFarm} onClose={() => setSelectedFarm(null)}
          tasks={tasks[taskFarm.id]} loadTasks={sync.loadTasks} synced={sync.status === "synced"}
          enqueue={(input) => sync.enqueue("tasks", { ...input, farmId: taskFarm.id })}
          initialTitle={cropName ? `${advisor.planTask} ${cropName}` : ""} />
      )}
    </section>
  );
}
