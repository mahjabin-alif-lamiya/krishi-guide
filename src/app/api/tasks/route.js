import { NextResponse } from "next/server";
import Farm from "../../../models/Farm";
import { getRequestAccount } from "../../../lib/account";
import { canChangeStatus } from "../../../lib/planner";

const reply = (data, status = 200) => NextResponse.json(data, {
  status,
  headers: { "Cache-Control": "no-store" },
});
const objectId = (value) => typeof value === "string" && /^[a-f0-9]{24}$/.test(value);
const publicTask = ({ _id, title, due, status, revision }) => ({ _id: String(_id), title, due, status, revision: revision ?? 0 });

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function GET(request) {
  try {
    const account = await getRequestAccount(request);
    if (!account) return reply({ code: "signIn" }, 401);
    const farmId = request.nextUrl.searchParams.get("farm");
    if (!objectId(farmId)) return reply({ code: "invalid" }, 400);
    const farm = await Farm.findOne({ _id: farmId, userId: account._id }).select("tasks");
    return farm ? reply({ owner: String(account._id), tasks: farm.tasks.map(publicTask) }) : reply({ code: "missing" }, 404);
  } catch (error) {
    console.error("Task list failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return reply({ code: "invalid" }, 403);
  const input = await request.json().catch(() => null);
  const { action, farmId, id, status, current, due, owner, operation, revision } = input ?? {};
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!objectId(farmId) || !objectId(id) || !objectId(owner) || !objectId(operation) ||
      (action === "create" ? !title || title.length > 100 || !validDate(due)
        : action !== "status" || !canChangeStatus(current, status) || !Number.isSafeInteger(revision) || revision < 0)) {
    return reply({ code: "invalid" }, 400);
  }

  try {
    const account = await getRequestAccount(request);
    if (!account) return reply({ code: "signIn" }, 401);
    if (owner !== String(account._id)) return reply({ code: "signIn" }, 403);
    const farmFilter = { _id: farmId, userId: account._id };
    let applied = false;

    if (action === "create") {
      await Farm.updateOne(
        { ...farmFilter, "tasks._id": { $ne: id }, $expr: { $lt: [{ $size: { $ifNull: ["$tasks", []] } }, 500] } },
        { $push: { tasks: { _id: id, title, due } } },
        { runValidators: true },
      );
    } else {
      const result = await Farm.updateOne(
        { ...farmFilter, tasks: { $elemMatch: { _id: id, status: current,
          revision: revision === 0 ? { $in: [0, null] } : revision, lastChange: { $ne: operation } } } },
        { $set: { "tasks.$.status": status, "tasks.$.lastChange": operation }, $inc: { "tasks.$.revision": 1 } },
        { runValidators: true },
      );
      applied = Boolean(result.matchedCount);
    }

    const farm = await Farm.findOne(farmFilter).select("tasks");
    const task = farm?.tasks.id(id);
    if (!farm || (action === "status" && !applied && task?.lastChange !== operation)) {
      return reply({ code: "conflict", current: task ? publicTask(task) : null }, 409);
    }
    if (!task) return reply({ code: "limited" }, 409);
    return reply({ tasks: farm.tasks.map(publicTask) });
  } catch (error) {
    console.error("Task change failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}
