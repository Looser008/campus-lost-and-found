import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import ItemCard from "../components/ItemCard.jsx";
import { useAuth } from "../AuthContext.jsx";

const CATEGORIES = [
  "Electronics",
  "Wallet",
  "ID Card",
  "Keys",
  "Books",
  "Bag",
  "Clothing",
  "Other",
];

export default function Home() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [kind, setKind] = useState("");
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("open");

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (kind) params.set("kind", kind);
      if (category) params.set("category", category);
      if (q.trim()) params.set("q", q.trim());
      params.set("status", status);

      setLoading(true);
      api(`/items?${params.toString()}`, { auth: false })
        .then((data) => {
          if (!active) return;
          setItems(data.items);
          setError("");
        })
        .catch((err) => active && setError(err.message))
        .finally(() => active && setLoading(false));
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [kind, category, q, status]);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-badge">Campus Lost &amp; Found</span>
          <h1>
            Lost something on campus? <span className="hero-highlight">Let&apos;s get it back.</span>
          </h1>
          <p>
            Find what you lost. Report what you found. Your campus community helps you get it
            back safely.
          </p>
          <div className="hero-actions">
            {user ? (
              <Link to="/report" className="btn btn-light">
                Report an item
              </Link>
            ) : (
              <Link to="/login" className="btn btn-light">
                Log in to report
              </Link>
            )}
            <a href="#items" className="btn btn-hero-ghost">
              Browse items
            </a>
          </div>
          <div className="hero-perks">
            <span>Campus email only</span>
            <span>Proof checked by admin</span>
            <span>Safe handover</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="hero-tile hero-tile-1">🎧</span>
          <span className="hero-tile hero-tile-2">🎒</span>
          <span className="hero-tile hero-tile-3">🔑</span>
        </div>
      </section>

      <div id="items" className="section-bar">
        <h2>Browse items</h2>
        {!loading && <span className="result-count">{items.length} item{items.length === 1 ? "" : "s"}</span>}
      </div>

      <section className="filters">
        <div className="chips">
          {[
            ["", "All"],
            ["found", "Found"],
            ["lost", "Lost"],
          ].map(([value, label]) => (
            <button
              key={value}
              className={`chip ${kind === value ? "active" : ""}`}
              onClick={() => setKind(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          className="input search"
          placeholder="Search by title, place or detail..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open items</option>
          <option value="claimed">Claimed</option>
          <option value="returned">Returned</option>
          <option value="all">All statuses</option>
        </select>
      </section>

      {error && <p className="error">{error}</p>}
      {loading && items.length === 0 ? (
        <p className="muted">Loading items...</p>
      ) : items.length === 0 ? (
        <div className="empty">
          <p>No items match your search.</p>
        </div>
      ) : (
        <div className="grid">
          {items.map((item) => (
            <ItemCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </>
  );
}
