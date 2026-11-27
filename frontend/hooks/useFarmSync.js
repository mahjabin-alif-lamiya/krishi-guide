"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { acknowledge, archiveConflict, emptyFarmData } from "../../src/lib/resilient/farmQueue";

export const offlineOwnerKey = "krishi-offline-owner";
const key = (owner) => "krishi-farm-data:" + owner;
const read = (owner) => JSON.parse(localStorage.getItem(key(owner))) ?? emptyFarmData();
const options = () => ({ cache: "no-store", signal: AbortSignal.timeout(12000) });

export default function useFarmSync(owner, verified) {
  const [snapshot, setSnapshot] = useState(null);
  const [status, setStatus] = useState("loading");
  const active = useRef(null);

  const update = useCallback(async (change) => {
    const write = () => {
      const data = change(read(owner));
      localStorage.setItem(key(owner), JSON.stringify(data));
      setSnapshot({ owner, data });
    };
    if (navigator.locks) await navigator.locks.request(key(owner), write);
    else write();
  }, [owner]);

  const sync = useCallback(() => {
    if (!owner || !verified || !navigator.onLine || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const opts = () => ({ ...options(),
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]) });
    async function run() {
      try {
        let entry;
        while (!controller.signal.aborted && (entry = read(owner).queue[0])) {
          if (entry.failure) return;
          setStatus("syncing");
          const response = await fetch("/api/" + entry.resource, {
            ...opts(), method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...entry.input, owner, operation: entry.operation }),
          });
          const result = await response.json();
          if (response.ok) await update((data) => acknowledge(data, entry, result));
          else {
            if ([400, 404, 409, 422].includes(response.status)) {
              await update((data) => ({ ...data, queue: data.queue.map((item) => item.operation === entry.operation
                ? { ...item, failure: result.code, current: result.current ?? null } : item) }));
            }
            setStatus([401, 403].includes(response.status) ? "signIn" : "failed");
            return;
          }
        }
        if (controller.signal.aborted) return;
        const response = await fetch("/api/farms", opts());
        if (response.status === 401) return setStatus("signIn");
        if (!response.ok) throw new Error("Could not refresh farms");
        const result = await response.json();
        if (result.owner !== owner) return setStatus("signIn");
        await update((data) => ({ ...data, farms: result.farms }));
        if (read(owner).queue.length) return run();
        setStatus("synced");
      } catch {
        if (!controller.signal.aborted) setStatus(navigator.onLine ? "failed" : "offline");
      }
    }
    const work = navigator.locks
      ? navigator.locks.request(key(owner) + ":sync", { ifAvailable: true }, (lock) => lock && run())
      : run();
    const finish = () => { if (active.current === controller) active.current = null; };
    work.then(finish, () => { finish(); setStatus("failed"); });
  }, [owner, verified, update]);

  useEffect(() => {
    if (!owner) return;
    const load = () => {
      try { setSnapshot({ owner, data: read(owner) }); }
      catch { setStatus("storage"); }
    };
    const offline = () => setStatus("offline");
    load();
    if (navigator.onLine) sync();
    else offline();
    window.addEventListener("storage", load);
    window.addEventListener("online", sync);
    window.addEventListener("offline", offline);
    const timer = setInterval(sync, 15000);
    return () => {
      active.current?.abort();
      active.current = null;
      clearInterval(timer);
      window.removeEventListener("storage", load);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", offline);
    };
  }, [owner, sync]);

  async function enqueue(resource, input) {
    try {
      const operation = crypto.randomUUID().replaceAll("-", "").slice(0, 24);
      await update((data) => ({ ...data, queue: [...data.queue, { resource, input, operation }] }));
      if (navigator.onLine) sync();
      else setStatus("offline");
      return true;
    } catch { setStatus("storage"); return false; }
  }

  const loadTasks = useCallback(async (farmId) => {
    if (!verified || !navigator.onLine) return;
    try {
      const before = JSON.stringify(read(owner).tasks[farmId]);
      const response = await fetch("/api/tasks?farm=" + farmId, options());
      if (!response.ok) return;
      const result = await response.json();
      if (result.owner !== owner) return;
      await update((data) => data.queue.length || JSON.stringify(data.tasks[farmId]) !== before
        ? data : { ...data, tasks: { ...data.tasks, [farmId]: result.tasks } });
    } catch {
      // Keep the cached list if the refresh fails.
    }
  }, [owner, update, verified]);

  async function keepServer(entry) {
    try {
      await update((data) => data.queue[0]?.operation === entry.operation
        ? archiveConflict(data, entry) : data);
      sync();
    } catch { setStatus("storage"); }
  }

  return { data: snapshot && snapshot.owner === owner ? snapshot.data : null, status, sync, enqueue, loadTasks, keepServer };
}
