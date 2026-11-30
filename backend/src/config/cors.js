const DEV_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:3000",
];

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
    const hasVercelOrigin = allowed.some((o) => o.endsWith(".vercel.app"));
    const isVercelPreview =
      hasVercelOrigin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized);

    if (allowed.includes(normalized) || isVercelPreview) {
      return callback(null, true);
    }

    console.warn("CORS blocked origin:", normalized, "Allowed:", allowed);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
};
