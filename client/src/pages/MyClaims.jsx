import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { Badge, formatDate } from "../components/ItemCard.jsx";

export default function MyClaims() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/claims/mine")
      .then((data) => setClaims(data.claims))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="admin-page">
      <div className="admin-head">
        <span className="eyebrow">Your activity</span>
        <h1>My claims</h1>
        <p className="muted">
          Items you claimed. The admin checks each claim and tells you the result.
        </p>
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <div className="page-loading" role="status">
          <span className="loader" aria-hidden="true" />
          <span className="muted">Loading your claims...</span>
        </div>
      ) : claims.length === 0 ? (
        <div className="empty">
          <span className="empty-emoji" aria-hidden="true">
            📭
          </span>
          <p>You have not claimed any item yet.</p>
          <Link to="/" className="btn btn-small">
            Browse items
          </Link>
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
                Sent on {formatDate(c.createdAt)}
                {c.item ? ` \u00b7 Item is ${c.item.status}` : ""}
              </p>
              <p className="claim-proof">{c.proofText}</p>
              {c.item?.reporter && (
                <div className="claim-actions">
                  <Link
                    to={`/messages?item=${c.item._id}&with=${c.item.reporter._id || c.item.reporter}`}
                    className="btn btn-small btn-outline"
                  >
                    💬 Message finder
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
