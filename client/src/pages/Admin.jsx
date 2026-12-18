import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { Badge, formatDate } from "../components/ItemCard.jsx";

const TABS = [
  ["pending", "⏳", "Pending"],
  ["approved", "✅", "Approved"],
  ["rejected", "🚫", "Rejected"],
  ["all", "📋", "All claims"],
];

const OVERVIEW = [
  ["totalItems", "📦", "Total items"],
  ["open", "🟢", "Open items"],
  ["claimed", "🤝", "Claimed"],
  ["returned", "✅", "Returned"],
  ["lost", "🔎", "Lost reports"],
  ["found", "🎁", "Found reports"],
];

export default function Admin() {
  const [claims, setClaims] = useState([]);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [overview, setOverview] = useState(null);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const query = filter === "all" ? "" : `?status=${filter}`;
    api(`/claims${query}`)
      .then((data) => setClaims(data.claims))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

    api("/claims")
      .then((data) => {
        const list = data.claims || [];
        const count = (s) => list.filter((c) => c.status === s).length;
        setStats({
          pending: count("pending"),
          approved: count("approved"),
          rejected: count("rejected"),
          total: list.length,
        });
      })
      .catch(() => {});

    api("/admin/stats")
      .then((data) => setOverview(data.stats))
      .catch(() => {});
  }, [filter]);

  useEffect(load, [load]);

  async function decide(claimId, status) {
    setMessage("");
    try {
      await api(`/claims/${claimId}`, { method: "PATCH", body: { status } });
      setMessage(status === "approved" ? "Claim approved. The item is now claimed." : "Claim rejected.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function markReturned(itemId) {
    setMessage("");
    try {
      await api(`/admin/items/${itemId}/status`, { method: "PATCH", body: { status: "returned" } });
      setMessage("Item marked as returned.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-head">
        <span className="eyebrow">Admin control</span>
        <h1>Admin dashboard</h1>
        <p className="muted">
          Check claim proofs. Approve the real owner. Then mark the item as returned at pickup.
        </p>
      </div>

      {overview && (
        <>
          <h2 className="sub-head">Overview</h2>
          <div className="overview-grid">
            {OVERVIEW.map(([key, icon, label]) => (
              <div className="overview-card" key={key}>
                <span className="ov-icon" aria-hidden="true">
                  {icon}
                </span>
                <span className="ov-num">{overview[key] ?? 0}</span>
                <span className="ov-label">{label}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="sub-head">Claims</h2>
      <div className="stat-grid">
        {TABS.map(([value, icon, label]) => (
          <button
            key={value}
            type="button"
            className={`stat-card stat-${value} ${filter === value ? "active" : ""}`}
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
          >
            <span className="stat-icon" aria-hidden="true">
              {icon}
            </span>
            <span className="stat-num">{value === "all" ? stats.total : stats[value]}</span>
            <span className="stat-label">{label}</span>
          </button>
        ))}
      </div>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      {loading ? (
        <div className="page-loading" role="status">
          <span className="loader" aria-hidden="true" />
          <span className="muted">Loading claims...</span>
        </div>
      ) : claims.length === 0 ? (
        <div className="empty">
          <span className="empty-emoji" aria-hidden="true">
            {filter === "pending" ? "🎉" : "📭"}
          </span>
          <p>{filter === "pending" ? "All clear. No claims waiting." : "No claims here."}</p>
        </div>
      ) : (
        <div className="claim-list">
          {claims.map((c) => (
            <article className="panel claim claim-card" key={c._id}>
              <div className="claim-head">
                <strong className="claim-title">
                  {c.item ? <Link to={`/items/${c.item._id}`}>{c.item.title}</Link> : "Item removed"}
                </strong>
                <Badge type={c.status}>{c.status}</Badge>
              </div>
              <p className="muted small claim-meta">
                Claimed by <strong>{c.claimant?.name}</strong> ({c.claimant?.email}) on{" "}
                {formatDate(c.createdAt)}
              </p>
              <p className="claim-proof">{c.proofText}</p>
              {c.proofPhoto && (
                <a href={c.proofPhoto} target="_blank" rel="noreferrer">
                  <img className="proof-photo" src={c.proofPhoto} alt="Proof" />
                </a>
              )}
              <div className="claim-actions">
                {c.status === "pending" && (
                  <>
                    <button className="btn btn-small" onClick={() => decide(c._id, "approved")}>
                      ✓ Approve
                    </button>
                    <button
                      className="btn btn-small btn-danger"
                      onClick={() => decide(c._id, "rejected")}
                    >
                      ✕ Reject
                    </button>
                  </>
                )}
                {c.status === "approved" && c.item?.status === "claimed" && (
                  <button className="btn btn-small btn-outline" onClick={() => markReturned(c.item._id)}>
                    📦 Mark as returned
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
