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
    <div>
      <h1>My claims</h1>
      {error && <p className="error">{error}</p>}
      {loading ? (
        <p className="muted">Loading...</p>
      ) : claims.length === 0 ? (
        <div className="empty">
          <p>You have not claimed any item yet.</p>
          <Link to="/" className="btn btn-small">Browse items</Link>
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
                Sent on {formatDate(c.createdAt)}
                {c.item ? ` \u00b7 Item is ${c.item.status}` : ""}
              </p>
              <p>{c.proofText}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
