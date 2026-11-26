"use client";

import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { SiteCopy } from "../layout/SiteShell";
import FarmTasks from "./FarmTasks";

export default function FarmList() {
  const { farms: text } = useContext(SiteCopy);
  const [farms, setFarms] = useState([]);
  const [editing, setEditing] = useState(null);
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [pending, setPending] = useState(true);
  const [notice, setNotice] = useState("");
  const [createId, setCreateId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/farms", { signal: controller.signal });
        const data = await response.json();
        if (response.ok) setFarms(data.farms);
        else setNotice(data.code);
      } catch {
        if (!controller.signal.aborted) setNotice("unavailable");
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }
    load();
    return () => controller.abort();
  }, []);

  async function change(input, form) {
    if (pending) return;
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/farms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) {
        setNotice(data.code);
        return;
      }
      setFarms((current) => {
        if (input.action === "remove") return current.filter((farm) => farm.id !== data.id);
        if (current.some((farm) => farm.id === data.farm.id)) {
          return current.map((farm) => farm.id === data.farm.id ? data.farm : farm);
        }
        return [data.farm, ...current];
      });
      if (input.action === "create") setCreateId("");
      if (input.action === "remove" && selectedFarm === data.id) setSelectedFarm(null);
      setEditing(null);
      form?.reset();
    } catch {
      setNotice("unavailable");
    } finally {
      setPending(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const area = fields.get("areaAcres");
    const id = editing?.id ?? (createId || crypto.randomUUID().replaceAll("-", "").slice(0, 24));
    if (!editing && !createId) setCreateId(id);
    change({ action: editing ? "edit" : "create", id, name: fields.get("name"), district: fields.get("district"), areaAcres: area === "" ? null : Number(area) }, form);
  }

  const taskFarm = farms.find((farm) => farm.id === selectedFarm);

  return (
    <section>
      <h1 className="text-3xl">{text.title}</h1>
      {notice === "signIn" ? (
        <Link href="/account" className="primary-button mt-4">{text.signIn}</Link>
      ) : (
        <>
          <form key={editing?.id ?? "new"} onSubmit={submit} className="service-card my-4 grid max-w-lg gap-3">
            <label>{text.name}<input className="control w-full" name="name" defaultValue={editing?.name} required maxLength={80} /></label>
            <label>{text.district}<input className="control w-full" name="district" defaultValue={editing?.district} required maxLength={80} /></label>
            <label>{text.area}<input className="control w-full" name="areaAcres" type="number" min="0.001" max="1000" step="0.001" defaultValue={editing?.areaAcres ?? ""} /></label>
            <div className="flex flex-wrap gap-2">
              <button className="primary-button" type="submit" disabled={pending}>{editing ? text.save : text.add}</button>
              {editing && <button type="button" className="control" onClick={() => setEditing(null)}>{text.cancel}</button>}
            </div>
          </form>
          {notice && <p role="status">{text[notice] ?? text.unavailable}</p>}
          {!pending && !farms.length && !notice && <p>{text.empty}</p>}
          <ul className="service-grid">
            {farms.map((farm) => (
              <li className="service-card" key={farm.id}>
                <h2>{farm.name}</h2>
                <p>{farm.district}{farm.areaAcres !== null && ` · ${farm.areaAcres} ${text.acres}`}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="control" disabled={pending} onClick={() => setSelectedFarm(farm.id)}>{text.tasks}</button>
                  <button type="button" className="control" disabled={pending} onClick={() => setEditing(farm)}>{text.edit}</button>
                  <button type="button" className="control" disabled={pending} onClick={() => {
                    if (window.confirm(text.confirm)) change({ action: "remove", id: farm.id });
                  }}>{text.remove}</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {taskFarm && <FarmTasks key={taskFarm.id} farm={taskFarm} onClose={() => setSelectedFarm(null)} />}
    </section>
  );
}
