import "server-only";

export async function callMlService(path, options) {
  const configured = process.env.ML_SERVICE_URL;
  if (!configured) return null;

  const base = new URL(configured);
  const prefix = base.pathname.replace(/\/+$/, "");
  base.pathname = `${prefix}/${path.replace(/^\/+/, "")}`;
  base.search = "";
  base.hash = "";

  const response = await fetch(base, {
    ...options,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, data };
}
