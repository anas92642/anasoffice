(function () {
  const CACHE = "dk_cache_v2", QUEUE = "dk_queue_v2", OLD = "dk_records_v1";
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const stable = (v) => v && typeof v === "object"
    ? "{" + Object.keys(v).sort().map((k) => k + ":" + stable(v[k])).join(",") + "}" : String(v);
  let flushing = false, version = 0, listener = () => {}, status = () => {};

  async function api(url, method, data) {
    const res = await fetch(url, {
      method: method || "GET", cache: "no-store",
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined
    });
    if (res.status === 401) { Auth.expired(); }
    return res;
  }

  function enqueue(op) { const q = read(QUEUE, []); q.push(op); write(QUEUE, q); version++; }

  async function flush() {
    if (flushing) return;
    flushing = true;
    try {
      let q;
      while ((q = read(QUEUE, [])).length) {
        const op = q[0];
        const res = op.del
          ? await api("/api/records/" + encodeURIComponent(op.del), "DELETE")
          : await api("/api/records", "POST", { changes: op.changes });
        if (!res.ok && res.status !== 400) throw new Error(res.status);
        const rest = read(QUEUE, []); rest.shift(); write(QUEUE, rest);
        status(res.ok ? "Online saved ✓" : "Data reject hua");
      }
    } catch (_) {
      status("Offline: internet aane par upload hoga");
    }
    flushing = false;
  }

  async function refresh() {
    await flush();
    if (read(QUEUE, []).length) return false;
    const before = version;
    try {
      const res = await api("/api/records");
      if (!res.ok) return false;
      const remote = (await res.json()).records;
      if (before !== version || read(QUEUE, []).length) return false;
      // one-time upload of data saved by the old version, only into an empty server
      const old = read(OLD, null);
      if (old) {
        localStorage.removeItem(OLD);
        write("dk_old_copy", old);
        if (!Object.keys(remote).length) { save(old); listener(); return true; }
      }
      if (stable(remote) !== stable(read(CACHE, {}))) { write(CACHE, remote); listener(); }
      return true;
    } catch (_) {
      status("Offline: server se rabta nahi");
      return false;
    }
  }

  function save(records) {
    const prev = read(CACHE, {}), changes = {};
    Object.keys(prev).forEach((d) => { if (!records[d]) enqueue({ del: d }); });
    Object.keys(records).forEach((d) => {
      Object.keys(records[d]).forEach((c) => {
        if (!prev[d] || !prev[d][c] || stable(prev[d][c]) !== stable(records[d][c])) {
          (changes[d] = changes[d] || {})[c] = records[d][c];
        }
      });
    });
    write(CACHE, records);
    if (Object.keys(changes).length) enqueue({ changes });
    flush();
  }

  window.Store = {
    load: () => read(CACHE, {}),
    save, refresh,
    start(onChange, onStatus) {
      listener = onChange; status = onStatus;
      refresh();
      setInterval(refresh, 5000);
      window.addEventListener("online", refresh);
      window.addEventListener("focus", refresh);
    }
  };
})();
