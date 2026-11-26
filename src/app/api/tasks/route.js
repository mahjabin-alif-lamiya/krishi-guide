import { NextResponse } from "next/server";
import Farm from "../../../models/Farm";
import { cookieName, getAccount } from "../../../lib/account";
import { canChangeStatus } from "../../../lib/planner";

const reply = (data, status = 200) => NextResponse.json(data, {
  status,
  headers: { "Cache-Control": "no-store" },
});
const objectId = (value) => typeof value === "string" && /^[a-f0-9]{24}$/.test(value);
const accountFor = (request) => getAccount(request.cookies.get(cookieName)?.value);

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function GET(request) {
  try {
    const account = await accountFor(request);
    if (!account) return reply({ code: "signIn" }, 401);
    const farmId = request.nextUrl.searchParams.get("farm");
    if (!objectId(farmId)) return reply({ code: "invalid" }, 400);
    const farm = await Farm.findOne({ _id: farmId, userId: account._id }).select("tasks");
    return farm ? reply({ tasks: farm.tasks }) : reply({ code: "missing" }, 404);
  } catch (error) {
    console.error("Task list failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return reply({ code: "invalid" }, 403);
  const input = await request.json().catch(() => null);
  const { action, farmId, id, status, current, due } = input ?? {};
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!objectId(farmId) || !objectId(id) ||
      (action === "create" ? !title || title.length > 100 || !validDate(due)
        : action !== "status" || !canChangeStatus(current, status))) {
    return reply({ code: "invalid" }, 400);
  }

  try {
    const account = await accountFor(request);
    if (!account) return reply({ code: "signIn" }, 401);
    const owner = { _id: farmId, userId: account._id };

    if (action === "create") {
      await Farm.updateOne(
        { ...owner, "tasks._id": { $ne: id }, $expr: { $lt: [{ $size: { $ifNull: ["$tasks", []] } }, 500] } },
        { $push: { tasks: { _id: id, title, due } } },
        { runValidators: true },
      );
    } else {
      const result = await Farm.updateOne(
        { ...owner, tasks: { $elemMatch: { _id: id, status: current } } },
        { $set: { "tasks.$.status": status } },
        { runValidators: true },
      );
      if (!result.matchedCount) return reply({ code: "conflict" }, 409);
    }

    const farm = await Farm.findOne(owner).select("tasks");
    if (!farm) return reply({ code: "missing" }, 404);
    if (action === "create" && !farm.tasks.id(id)) return reply({ code: "limited" }, 409);
    return reply({ tasks: farm.tasks });
  } catch (error) {
    console.error("Task change failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}
