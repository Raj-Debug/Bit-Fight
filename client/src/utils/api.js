export const API = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

export const TIERS = [
  { name: "INITIATE", min: 0, next: 1200 },
  { name: "CONTENDER", min: 1200, next: 1400 },
  { name: "VANGUARD", min: 1400, next: 1600 },
  { name: "APEX", min: 1600, next: null },
];

export async function fetchMe(token) {
  const res = await fetch(`${API}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error("Not authenticated");
  }

  const data = await res.json();
  return data.user;
}

export async function fetchLeaderboard(token) {
  const res = await fetch(`${API}/api/leaderboard`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error("Could not load leaderboard");
  }

  const data = await res.json();
  return Array.isArray(data) ? data : data.leaderboard || [];
}

export async function authenticateUser(isRegister, payload) {
  const path = isRegister ? "/api/auth/register" : "/api/auth/login";
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || data.error || "Authentication failed");
  }

  return data;
}

export async function createGuestSession() {
  const res = await fetch(`${API}/api/auth/guest`, {
    method: "POST",
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Could not start guest session");
  }

  return data;
}

export async function updateUsername(token, username) {
  const res = await fetch(`${API}/api/auth/username`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ username }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Could not update username");
  }

  return data.user;
}

export async function fetchPotd() {
  const res = await fetch(`${API}/api/potd`);
  if (!res.ok) {
    throw new Error("Could not load Problem of the Day");
  }
  return res.json();
}

export async function runPotdCode(token, payload) {
  const res = await fetch(`${API}/api/potd/run`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Failed to run code");
  }
  return data;
}

export async function submitPotdCode(token, payload) {
  const res = await fetch(`${API}/api/potd/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Failed to submit code");
  }
  return data;
}

export function fighterId(player) {
  return String(player?._id ?? player?.id ?? "");
}

export function eloOf(player) {
  return player?.stats?.elo ?? player?.rating ?? null;
}

export function tierFor(elo) {
  for (let i = TIERS.length - 1; i >= 0; i -= 1) {
    if (elo >= TIERS[i].min) {
      return TIERS[i];
    }
  }
  return TIERS[0];
}
