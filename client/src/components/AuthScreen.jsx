import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { authenticateUser } from "../utils/api";

export default function AuthScreen({ onAuthSuccess, onCancel }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const payload = isRegister
      ? { username: username.trim(), email: email.trim(), password }
      : { email: email.trim(), password };

    try {
      const data = await authenticateUser(isRegister, payload);
      onAuthSuccess(data);
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-screen art-canvas">
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <div className="auth-art-strip" aria-hidden="true" />

        <div className="auth-inner">
          <div className="auth-header">
            <BrandMark size="lg" />
            <h1 className="auth-title">
              Enter the <em>duel</em>
            </h1>
          </div>

          <div className="segmented" role="tablist" aria-label="Authentication Mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`segmented-btn ${!isRegister ? "is-active" : ""}`}
              onClick={() => {
                setIsRegister(false);
                setError("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`segmented-btn ${isRegister ? "is-active" : ""}`}
              onClick={() => {
                setIsRegister(true);
                setError("");
              }}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <div className="field">
                <label htmlFor="auth-username">Username</label>
                <input
                  id="auth-username"
                  type="text"
                  placeholder="your_handle"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
              />
            </div>

            {error && (
              <motion.div
                className="auth-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
              >
                <AlertCircle size={15} strokeWidth={2.2} />
                <span>{error}</span>
              </motion.div>
            )}

            <button
              type="submit"
              className="btn-aurora auth-submit"
              disabled={submitting}
            >
              {submitting
                ? "Authenticating..."
                : isRegister
                  ? "Create Account"
                  : "Sign In"}
            </button>

            {onCancel ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={onCancel}
                style={{ width: "100%", marginTop: "0.5rem" }}
              >
                Continue as Guest
              </button>
            ) : null}
          </form>
        </div>
      </motion.div>
    </div>
  );
}
