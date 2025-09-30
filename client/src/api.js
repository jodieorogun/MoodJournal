const API = import.meta?.env?.VITE_API_URL || "http://localhost:5001";

async function toJSON(res) {
  const ct = res.headers.get("content-type") || "";
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${text.slice(0,200)}`);
  if (!ct.includes("application/json")) throw new Error(`Non-JSON: ${text.slice(0,200)}`);
  return JSON.parse(text);
}

export async function createEntry(payload) {
  const res = await fetch(`${API}/api/entries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return toJSON(res);
}

export async function listEntries({ page = 1, limit = 50, q } = {}) {
  const url = new URL(`${API}/api/entries`);
  url.searchParams.set("page", page);
  url.searchParams.set("limit", limit);
  if (q) url.searchParams.set("q", q);
  const res = await fetch(url);
  return toJSON(res);
}

export async function deleteEntry(id) {
  const res = await fetch(`${API}/api/entries/${id}`, { method: "DELETE" });
  return toJSON(res);
}
