import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { Badge, formatDate } from "../components/ItemCard.jsx";
import { useAuth } from "../AuthContext.jsx";

export default function Item() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    api(`/items/${id}`, { auth: false })
      .then((data) => {
        setItem(data.item);
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

  if (loading) return <p className="muted">Loading item...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!item) return null;

  const isReporter = user && (item.reporter?._id === user.id || item.reporter?._id === user._id);
  const canSeeClaims = user && (user.isAdmin || isReporter);
  const canClaim = user && !isReporter && item.kind === "found" && item.status === "open";

  return (
    <div className="item-page">
      <Link to="/" className="back-link">
        &larr; Back to all items
      </Link>

      <div className="item-layout">
        <div className="item-photo">
          {item.photo ? <img src={item.photo} alt={item.title} /> : <div className="no-photo big">No photo</div>}
        </div>

        <div className="item-info">
          <div className="badges">
            <Badge type={item.kind}>{item.kind === "lost" ? "Lost item" : "Found item"}</Badge>
            <Badge type={item.status}>
              {item.status === "open" ? "Open" : item.status === "claimed" ? "Claimed" : "Returned"}
            </Badge>
          </div>
          <h1>{item.title}</h1>
          <p className="description">{item.description}</p>

          <dl className="meta">
            <div>
              <dt>Category</dt>
              <dd>{item.category}</dd>
            </div>
            <div>
              <dt>Place</dt>
              <dd>{item.place}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{formatDate(item.date)}</dd>
            </div>
            <div>
              <dt>Reported by</dt>
              <dd>{item.reporter?.name || "Unknown"}</dd>
            </div>
          </dl>

          {item.kind === "found" && item.status === "open" && (
            <div className="panel">
              {!user && (
                <p>
                  <Link to="/login">Log in</Link> with your campus email to claim this item.
                </p>
              )}
              {user && isReporter && (
                <p className="muted">You reported this item. The admin will check claims for it.</p>
              )}
              {canClaim && <ClaimForm itemId={item._id} onDone={load} />}
            </div>
          )}

          {user?.isAdmin && item.status !== "open" && (
            <AdminStatusButton item={item} onDone={load} />
          )}
        </div>
      </div>

      {canSeeClaims && <ClaimsList itemId={item._id} isAdmin={user.isAdmin} onChanged={load} />}
    </div>
  );
}

function ClaimForm({ itemId, onDone }) {
  const [proofText, setProofText] = useState("");
  const [proofPhoto, setProofPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("itemId", itemId);
      form.append("proofText", proofText);
      if (proofPhoto) form.append("proofPhoto", proofPhoto);
      await api("/claims", { method: "POST", body: form });
      setDone(true);
      onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return <p className="success">Claim sent. The admin will check it and contact you.</p>;
  }

  return (
    <form onSubmit={submit}>
      <h3>Claim this item</h3>
      <p className="muted small">
        The admin will not show this to others. Write a detail only the owner knows, like a
        scratch, a sticker, or what is inside.
      </p>
      <label className="label" htmlFor="proofText">
        Proof of ownership
      </label>
      <textarea
        id="proofText"
        className="input"
        rows={3}
        required
        value={proofText}
        onChange={(e) => setProofText(e.target.value)}
      />
      <label className="label" htmlFor="proofPhoto">
        Photo proof (optional)
      </label>
      <input
        id="proofPhoto"
        type="file"
        accept="image/*"
        onChange={(e) => setProofPhoto(e.target.files[0] || null)}
      />
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={busy}>
        {busy ? "Sending..." : "Send claim"}
      </button>
    </form>
  );
}

function AdminStatusButton({ item, onDone }) {
  const [busy, setBusy] = useState(false);
  const nextStatus = item.status === "claimed" ? "returned" : "open";

  async function change() {
    setBusy(true);
    try {
      await api(`/admin/items/${item._id}/status`, { method: "PATCH", body: { status: nextStatus } });
      onDone?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button className="btn btn-outline" onClick={change} disabled={busy}>
      {nextStatus === "returned" ? "Mark as returned" : "Reopen item"}
    </button>
  );
}

function ClaimsList({ itemId, isAdmin, onChanged }) {
  const [claims, setClaims] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api(`/items/${itemId}/claims`)
      .then((data) => setClaims(data.claims))
      .catch((err) => setError(err.message));
  }, [itemId]);

  useEffect(load, [load]);

  async function decide(claimId, status) {
    try {
      await api(`/claims/${claimId}`, { method: "PATCH", body: { status } });
      load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (claims.length === 0) return null;

  return (
    <section className="panel claims-panel">
      <h2>Claim requests ({claims.length})</h2>
      {claims.map((c) => (
        <div className="claim" key={c._id}>
          <div className="claim-head">
            <strong>{c.claimant?.name}</strong>
            <span className="muted small">{c.claimant?.email}</span>
            <Badge type={c.status}>{c.status}</Badge>
          </div>
          <p>{c.proofText}</p>
          {c.proofPhoto && (
            <a href={c.proofPhoto} target="_blank" rel="noreferrer">
              <img className="proof-photo" src={c.proofPhoto} alt="Proof" />
            </a>
          )}
          {isAdmin && c.status === "pending" && (
            <div className="claim-actions">
              <button className="btn btn-small" onClick={() => decide(c._id, "approved")}>
                Approve
              </button>
              <button className="btn btn-small btn-danger" onClick={() => decide(c._id, "rejected")}>
                Reject
              </button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
