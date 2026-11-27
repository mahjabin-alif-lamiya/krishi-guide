import { NextResponse } from "next/server";
import Farm from "../../../models/Farm";
import { getRequestAccount } from "../../../lib/account";

const reply = (data, status = 200) => NextResponse.json(data, {
  status,
  headers: { "Cache-Control": "no-store" },
});

const publicFarm = ({ _id, name, district, areaAcres, revision, updatedAt }) => ({
  id: String(_id), name, district, areaAcres, revision: revision ?? 0, updatedAt,
});
const objectId = (value) => typeof value === "string" && /^[a-f0-9]{24}$/.test(value);

export async function GET(request) {
  try {
    const account = await getRequestAccount(request);
    if (!account) return reply({ code: "signIn" }, 401);
    const farms = await Farm.find({ userId: account._id }).sort({ createdAt: -1, _id: -1 });
    return reply({ owner: String(account._id), farms: farms.map(publicFarm) });
  } catch (error) {
    console.error("Farm list failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return reply({ code: "invalid" }, 403);
  const input = await request.json().catch(() => null);
  const { action, id, owner, revision, operation, updatedAt } = input ?? {};
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const district = typeof input?.district === "string" ? input.district.trim() : "";
  const areaAcres = input?.areaAcres === null ? null : input?.areaAcres;

  if (!["create", "edit", "remove"].includes(action) ||
      !objectId(id) || !objectId(owner) || !objectId(operation) ||
      (action === "edit" && (!Number.isSafeInteger(revision) || revision < 0)) ||
      (action === "remove" && (typeof updatedAt !== "string" || !Number.isFinite(Date.parse(updatedAt)))) ||
      (action !== "remove" && (!name || name.length > 80 || !district || district.length > 80 ||
        (areaAcres !== null && (!Number.isFinite(areaAcres) || areaAcres < 0.001 || areaAcres > 1000))))) {
    return reply({ code: "invalid" }, 400);
  }

  try {
    const account = await getRequestAccount(request);
    if (!account) return reply({ code: "signIn" }, 401);
    if (owner !== String(account._id)) return reply({ code: "signIn" }, 403);
    const filter = { _id: id, userId: account._id };

    if (action === "remove") {
      const result = await Farm.deleteOne({ ...filter, updatedAt });
      if (result.deletedCount) return reply({ id });
      const latest = await Farm.findOne(filter);
      return latest ? reply({ code: "conflict", current: publicFarm(latest) }, 409) : reply({ id });
    }

    const fields = { name, district, areaAcres };
    if (action === "create") {
      const now = new Date();
      const farm = await Farm.findOneAndUpdate(filter,
        { $setOnInsert: { ...fields, createdAt: now, updatedAt: now } },
        { upsert: true, returnDocument: "after", runValidators: true, timestamps: false });
      return reply({ farm: publicFarm(farm) });
    }
    const farm = await Farm.findOneAndUpdate(
      { ...filter, revision: revision === 0 ? { $in: [0, null] } : revision, lastChange: { $ne: operation } },
      { $set: { ...fields, lastChange: operation }, $inc: { revision: 1 } },
      { returnDocument: "after", runValidators: true },
    );
    if (farm) return reply({ farm: publicFarm(farm) });
    const latest = await Farm.findOne(filter);
    if (latest?.lastChange === operation) return reply({ farm: publicFarm(latest) });
    return reply({ code: "conflict", current: latest ? publicFarm(latest) : null }, 409);
  } catch (error) {
    if (error.code === 11000) return reply({ code: "invalid" }, 409);
    console.error("Farm change failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}
