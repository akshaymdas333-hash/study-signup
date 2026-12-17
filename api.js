// Data layer. Talks to the Google Apps Script backend when API_URL is set,
// otherwise keeps everything in this browser's localStorage (demo mode).
(function () {
  const cfg = window.STUDY_CONFIG;
  const LIVE = Boolean(cfg.API_URL);
  const KEY = "study-signup-demo";

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  }
  function save(rows) { localStorage.setItem(KEY, JSON.stringify(rows)); }

  function withCounts(sessions, rows) {
    return sessions.map((s) => ({
      ...s,
      booked: rows.filter((r) => r.sessionId === s.id).length,
    }));
  }

  // Apps Script accepts text/plain POSTs without a CORS preflight.
  async function post(body) {
    const res = await fetch(cfg.API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error("Server error " + res.status);
    return res.json();
  }

  window.StudyAPI = {
    live: LIVE,

    async getSessions() {
      if (LIVE) {
        const data = await post({ action: "sessions" });
        return data.sessions;
      }
      return withCounts(cfg.sessions, load());
    },

    async signup(p) {
      if (LIVE) return post({ action: "signup", participant: p });
      const rows = load();
      const s = cfg.sessions.find((x) => x.id === p.sessionId);
      if (!s) return { ok: false, error: "Unknown session." };
      if (rows.some((r) => r.email.toLowerCase() === p.email.toLowerCase()))
        return { ok: false, error: "This email is already signed up." };
      if (rows.filter((r) => r.sessionId === s.id).length >= s.capacity)
        return { ok: false, error: "Sorry, that session has just filled up. Please pick another." };
      rows.push({
        ...p,
        id: "p" + Date.now(),
        timestamp: new Date().toISOString(),
        attended: false,
        incentive: false,
      });
      save(rows);
      return { ok: true, sessionLabel: s.label };
    },

    async adminList(adminKey) {
      if (LIVE) return post({ action: "list", key: adminKey });
      const rows = load();
      return { ok: true, rows, sessions: withCounts(cfg.sessions, rows) };
    },

    async adminUpdate(adminKey, id, field, value) {
      if (LIVE) return post({ action: "update", key: adminKey, id, field, value });
      const rows = load();
      const r = rows.find((x) => x.id === id);
      if (r && (field === "attended" || field === "incentive")) r[field] = Boolean(value);
      save(rows);
      return { ok: true };
    },
  };
})();
