import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { Badge, formatDate } from "../components/ItemCard.jsx";

export default function Admin() {
  const [claims, setClaims] = useState([]);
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
    <div>
      <h1>Admin</h1>
      <p className="muted">Check claim proofs. Approve the real owner. Then mark the item as returned at pickup.</p>

      <div className="chips">
        {[
          ["pending", "Pending"],
          ["approved", "Approved"],
          ["rejected", "Rejected"],
          ["all", "All"],
        ].map(([value, label]) => (
          <button
            key={value}
            className={`chip ${filter === value ? "active" : ""}`}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
      {loading ? (
        <p className="muted">Loading...</p>
      ) : claims.length === 0 ? (
        <div className="empty">
          <p>No claims here.</p>
        </div>
      ) : (
        <div className="claim-list">
          {claims.map((c) => (
            <div className="panel claim" key={c._id}>
              <div className="claim-head">
                <strong>
                  {c.item ? (
                    <Link to={`/items/${c.item._id}`}>{c.item.title}</Link>
                  ) : (
                    "Item removed"
                  )}
                </strong>
                <Badge type={c.status}>{c.status}</Badge>
              </div>
              <p className="muted small">
                Claimed by {c.claimant?.name} ({c.claimant?.email}) on {formatDate(c.createdAt)}
              </p>
              <p>{c.proofText}</p>
              {c.proofPhoto && (
                <a href={c.proofPhoto} target="_blank" rel="noreferrer">
                  <img className="proof-photo" src={c.proofPhoto} alt="Proof" />
                </a>
              )}
              <div className="claim-actions">
                {c.status === "pending" && (
                  <>
                    <button className="btn btn-small" onClick={() => decide(c._id, "approved")}>
                      Approve
                    </button>
                    <button
                      className="btn btn-small btn-danger"
                      onClick={() => decide(c._id, "rejected")}
                    >
                      Reject
                    </button>
                  </>
                )}
                {c.status === "approved" && c.item?.status === "claimed" && (
                  <button className="btn btn-small btn-outline" onClick={() => markReturned(c.item._id)}>
                    Mark as returned
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
