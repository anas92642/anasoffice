const Auth = (function () {
  const KEY = "dk_session_v2";
  const post = (url, data) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data || {}) });

  async function login(username, password) {
    try {
      const res = await post("/api/login", { username, password });
      const data = await res.json();
      if (res.ok) localStorage.setItem(KEY, data.user);
      return { ok: res.ok, message: data.message };
    } catch (_) {
      return { ok: false, message: "Server se rabta nahi. Website server ke link se kholein." };
    }
  }

  function expired() {
    localStorage.removeItem(KEY);
    window.location.replace("index.html");
  }

  async function logout() {
    try { await post("/api/logout"); } catch (_) {}
    expired();
  }

  async function changePassword(currentPassword, newPassword) {
    try {
      const res = await post("/api/password", { currentPassword, newPassword });
      return await res.json();
    } catch (_) {
      return { ok: false, message: "Server se rabta nahi." };
    }
  }

  return {
    login, logout, expired, changePassword,
    isLoggedIn: () => Boolean(localStorage.getItem(KEY)),
    getSessionUser: () => localStorage.getItem(KEY) || "Anas"
  };
})();
