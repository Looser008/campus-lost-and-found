import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

export default function Login() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [domain, setDomain] = useState("campus.edu");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/health", { auth: false })
      .then((data) => data.campusDomain && setDomain(data.campusDomain))
      .catch(() => {});
  }, []);

  function switchMode(next) {
    setMode(next);
    setError("");
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") await signup(name, email, password);
      else await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <aside className="auth-art">
          <span className="auth-art-badge">🔒 Campus only</span>
          <h2>
            Lost something?
            <br />
            We help you get it back.
          </h2>
          <p>
            Report found items, claim what is yours with proof, and pick it up after the admin
            check.
          </p>
          <div className="auth-tiles" aria-hidden="true">
            <span className="auth-tile t1">🎧</span>
            <span className="auth-tile t2">🔑</span>
            <span className="auth-tile t3">🎒</span>
            <span className="auth-tile t4">🪪</span>
          </div>
        </aside>

        <div className="auth-panel">
          <span className="eyebrow">{mode === "login" ? "Welcome back" : "New member"}</span>
          <h1>{mode === "login" ? "Log in" : "Create account"}</h1>
          <p className="muted small">Use your campus email ending with @{domain}.</p>

          <div className="auth-switch" role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "active" : ""}
              onClick={() => switchMode("login")}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={mode === "signup" ? "active" : ""}
              onClick={() => switchMode("signup")}
            >
              Sign up
            </button>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {mode === "signup" && (
              <div className="input-wrap">
                <span className="input-icon" aria-hidden="true">
                  👤
                </span>
                <input
                  id="name"
                  className="input with-icon"
                  required
                  placeholder="Your full name"
                  aria-label="Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="input-wrap">
              <span className="input-icon" aria-hidden="true">
                ✉️
              </span>
              <input
                id="email"
                className="input with-icon"
                type="email"
                required
                placeholder={`you@${domain}`}
                aria-label="Campus email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="input-wrap">
              <span className="input-icon" aria-hidden="true">
                🔑
              </span>
              <input
                id="password"
                className="input with-icon"
                type="password"
                required
                minLength={6}
                placeholder="Password (6+ characters)"
                aria-label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && <p className="error">{error}</p>}

            <button className="btn auth-submit" disabled={busy}>
              {busy ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
            </button>
          </form>

          <p className="muted small auth-foot">
            {mode === "login" ? "New here? " : "Already have an account? "}
            <button
              type="button"
              className="link-btn"
              onClick={() => switchMode(mode === "login" ? "signup" : "login")}
            >
              {mode === "login" ? "Create an account" : "Log in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
