import { NextResponse } from "next/server";
import Farm from "../../../models/Farm";
import { cookieName, getAccount } from "../../../lib/account";

const reply = (data, status = 200) => NextResponse.json(data, {
  status,
  headers: { "Cache-Control": "no-store" },
});

const accountFor = (request) => getAccount(request.cookies.get(cookieName)?.value);
const publicFarm = ({ _id, name, district, areaAcres }) => ({ id: _id.toString(), name, district, areaAcres });

export async function GET(request) {
  try {
    const account = await accountFor(request);
    if (!account) return reply({ code: "signIn" }, 401);
    const farms = await Farm.find({ userId: account._id }).sort({ createdAt: -1, _id: -1 });
    return reply({ farms: farms.map(publicFarm) });
  } catch (error) {
    console.error("Farm list failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}

export async function POST(request) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return reply({ code: "invalid" }, 403);
  const input = await request.json().catch(() => null);
  const { action, id } = input ?? {};
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const district = typeof input?.district === "string" ? input.district.trim() : "";
  const areaAcres = input?.areaAcres === null ? null : input?.areaAcres;

  if (!["create", "edit", "remove"].includes(action) ||
      typeof id !== "string" || !/^[a-f\d]{24}$/.test(id) ||
      (action !== "remove" && (!name || name.length > 80 || !district || district.length > 80 ||
        (areaAcres !== null && (!Number.isFinite(areaAcres) || areaAcres < 0.001 || areaAcres > 1000))))) {
    return reply({ code: "invalid" }, 400);
  }

  try {
    const account = await accountFor(request);
    if (!account) return reply({ code: "signIn" }, 401);
    const filter = { _id: id, userId: account._id };

    if (action === "remove") {
      const result = await Farm.deleteOne(filter);
      return result.deletedCount ? reply({ id }) : reply({ code: "missing" }, 404);
    }

    const fields = { name, district, areaAcres };
    const farm = action === "create"
      ? await Farm.findOneAndUpdate(filter, { $setOnInsert: fields }, { upsert: true, returnDocument: "after", runValidators: true })
      : await Farm.findOneAndUpdate(filter, { $set: fields }, { returnDocument: "after", runValidators: true });

    return farm ? reply({ farm: publicFarm(farm) }) : reply({ code: "missing" }, 404);
  } catch (error) {
    if (error.code === 11000) return reply({ code: "invalid" }, 409);
    console.error("Farm change failed", error.name);
    return reply({ code: "unavailable" }, 503);
  }
}
