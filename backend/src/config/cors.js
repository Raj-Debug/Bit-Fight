const DEV_ORIGINS = ["http://localhost:5173", "http://localhost:3000"];

export function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || "";
  const configured = raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  return Array.from(new Set([...configured, ...DEV_ORIGINS]));
}

export const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }
    const normalized = origin.replace(/\/+$/, "");
    const allowed = getAllowedOrigins();
    if (allowed.includes(normalized)) {
      return callback(null, true);
    }
    console.warn("CORS blocked origin:", normalized, "Allowed:", allowed);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
};
