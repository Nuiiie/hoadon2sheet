import { get, set, del } from "idb-keyval";

const KEY = "hoadon2sheet-workspace-v1";

export async function loadWorkspace() {
  try {
    return await get(KEY);
  } catch {
    return null;
  }
}

export async function saveWorkspace(invoices) {
  try {
    // Keep raw text bounded so a large batch does not exhaust browser storage.
    const serializable = invoices.map((invoice) => ({
      ...invoice,
      rawText: (invoice.rawText || "").slice(0, 60000),
    }));
    await set(KEY, { savedAt: new Date().toISOString(), invoices: serializable });
  } catch {
    // Export still works when private mode or storage policy blocks IndexedDB.
  }
}

export async function clearWorkspace() {
  try {
    await del(KEY);
  } catch {
    // no-op
  }
}