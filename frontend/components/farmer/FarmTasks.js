"use client";

import { useContext, useEffect, useState } from "react";
import { SiteCopy } from "../layout/SiteShell";
import { canChangeStatus } from "../../../src/lib/planner";

const statuses = ["pending", "in-progress", "done", "skipped"];

export default function FarmTasks({ farm, onClose }) {
  const { tasks: text } = useContext(SiteCopy);
  const [tasks, setTasks] = useState([]);
  const [pending, setPending] = useState(true);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [newest, setNewest] = useState(false);
  const [id, setId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/tasks?farm=${farm.id}`, { signal: controller.signal });
        const data = await response.json();
        if (response.ok) setTasks(data.tasks);
        else setNotice(data.code);
      } catch {
        if (!controller.signal.aborted) setNotice("unavailable");
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }
    load();
    return () => controller.abort();
  }, [farm.id]);

  async function change(input, form) {
    if (pending) return;
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, farmId: farm.id }),
      });
      const data = await response.json();
      if (response.ok) {
        setTasks(data.tasks);
        if (form) {
          form.reset();
          setId("");
        }
      } else {
        setNotice(data.code);
        if (data.code === "conflict") {
          const latest = await fetch(`/api/tasks?farm=${farm.id}`);
          if (latest.ok) setTasks((await latest.json()).tasks);
        }
      }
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
    const taskId = id || crypto.randomUUID().replaceAll("-", "").slice(0, 24);
    setId(taskId);
    change({ action: "create", id: taskId, title: fields.get("title"), due: fields.get("due") }, form);
  }

  const visible = tasks
    .filter(({ title, status }) => (!filter || status === filter) && title.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((first, second) => (newest ? -1 : 1) * first.due.localeCompare(second.due));

  return (
    <section className="service-card mt-6">
      <h2 className="text-2xl">{text.title} · {farm.name}</h2>
      <p className="my-2">{text.completed} {tasks.filter(({ status }) => status === "done").length} / {tasks.length}</p>
      <button type="button" className="control" onClick={onClose}>{text.close}</button>
      <form onSubmit={submit} className="my-4 grid max-w-lg gap-3">
        <label>{text.name}<input className="control w-full" name="title" required maxLength={100} /></label>
        <label>{text.due}<input className="control w-full" name="due" type="date" required /></label>
        <button type="submit" className="primary-button w-fit" disabled={pending}>{text.add}</button>
      </form>
      <div className="my-4 flex flex-wrap gap-3">
        <label>{text.search}<input className="control block" type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <label>{text.filter}<select className="control block" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">{text.all}</option>
          {statuses.map((status) => <option key={status} value={status}>{text.states[status]}</option>)}
        </select></label>
        <label>{text.sort}<select className="control block" value={newest ? "latest" : "earliest"} onChange={(event) => setNewest(event.target.value === "latest")}>
          <option value="earliest">{text.earliest}</option><option value="latest">{text.latest}</option>
        </select></label>
      </div>
      {notice && <p role="status">{text[notice] ?? text.unavailable}</p>}
      {!pending && !visible.length && !notice && <p>{text.empty}</p>}
      <ul className="grid gap-3">
        {visible.map((task) => (
          <li className="service-card" key={task._id}>
            <strong>{task.title}</strong>
            <p><time dateTime={task.due}>{task.due}</time> · {text.states[task.status]}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {statuses.filter((status) => canChangeStatus(task.status, status)).map((status) => (
                <button type="button" className="control" key={status} disabled={pending}
                  onClick={() => change({ action: "status", id: task._id, current: task.status, status })}>
                  {text.states[status]}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
