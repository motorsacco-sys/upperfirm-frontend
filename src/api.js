const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
const KEY = "uf_refresh";
let access = null, refreshing = null;
let onEnd = () => {};
export const onSessionEnd = (fn) => { onEnd = fn; };

export function setSession(s) {
  access = s?.accessToken ?? null;
  if (s) localStorage.setItem(KEY, s.refreshToken);
  else { localStorage.removeItem(KEY); onEnd(); }
}
export const hasSession = () => !!localStorage.getItem(KEY);

async function send(path, { method = "GET", body } = {}) {
  const headers = {};
  if (access) headers.Authorization = `Bearer ${access}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}/api${path}`, { mode: "cors", method, headers, body: isForm ? body : body && JSON.stringify(body) });
  const json = await res.json().catch(() => null);
  if (!json?.success) {
    const e = new Error(json?.error?.message ?? "Can't reach the server");
    Object.assign(e, { code: json?.error?.code, details: json?.error?.details });
    throw e;
  }
  return json.data;
}

// Only one refresh at a time: a refresh token works once.
export function refresh() {
  refreshing ??= send("/auth/refresh", { method: "POST", body: { refreshToken: localStorage.getItem(KEY) } })
    .then(setSession)
    .catch((e) => { if (["INVALID_REFRESH_TOKEN", "REFRESH_TOKEN_REUSED", "ACCOUNT_SUSPENDED", "SACCO_SUSPENDED"].includes(e.code)) setSession(null); throw e; })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function api(path, opts) {
  try { return await send(path, opts); }
  catch (e) {
    if (["ACCOUNT_SUSPENDED", "SACCO_SUSPENDED"].includes(e.code)) setSession(null);
    if (e.code !== "TOKEN_EXPIRED") throw e;
    await refresh();
    return send(path, opts);
  }
}
