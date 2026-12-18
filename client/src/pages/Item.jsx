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

  if (loading) {
    return (
      <div className="page-loading" role="status">
        <span className="loader" aria-hidden="true" />
        <span className="muted">Loading item...</span>
      </div>
    );
  }
  if (error) return <p className="error">{error}</p>;
  if (!item) return null;

  const isReporter = user && (item.reporter?._id === user.id || item.reporter?._id === user._id);
  const canSeeClaims = user && (user.isAdmin || isReporter);
  const canClaim = user && !isReporter && item.kind === "found" && item.status === "open";
  const canSight = user && !isReporter && item.kind === "lost" && item.status === "open";
  const canSeeSightings = user && (user.isAdmin || isReporter) && item.kind === "lost";

  return (
    <div className="item-page">
      <Link to="/" className="back-link">
        &larr; Back to all items
      </Link>

      <div className="item-layout item-layout-rich">
        <div className="item-photo item-photo-rich">
          {item.photo ? (
            <img src={item.photo} alt={item.title} />
          ) : (
            <div className="no-photo big">
              <span className="no-photo-emoji" aria-hidden="true">
                📦
              </span>
              No photo yet
            </div>
          )}
          <span className={`tag tag-${item.kind}`}>
            {item.kind === "lost" ? "Lost" : "Found"}
          </span>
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

          <dl className="meta meta-rich">
            <div>
              <dt>
                <span className="meta-ico" aria-hidden="true">
                  🗂️
                </span>
                Category
              </dt>
              <dd>{item.category}</dd>
            </div>
            <div>
              <dt>
                <span className="meta-ico" aria-hidden="true">
                  📍
                </span>
                Place
              </dt>
              <dd>{item.place}</dd>
            </div>
            <div>
              <dt>
                <span className="meta-ico" aria-hidden="true">
                  📅
                </span>
                Date
              </dt>
              <dd>{formatDate(item.date)}</dd>
            </div>
            <div>
              <dt>
                <span className="meta-ico" aria-hidden="true">
                  👤
                </span>
                Reported by
              </dt>
              <dd>{item.reporter?.name || "Unknown"}</dd>
            </div>
          </dl>

          {item.kind === "found" && item.status === "open" && (
            <div className="panel claim-panel">
              {!user && (
                <p className="claim-note">
                  <span className="claim-note-icon" aria-hidden="true">
                    🔐
                  </span>
                  <span>
                    <Link to="/login">Log in</Link> with your campus email to claim this item.
                  </span>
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

          {canSight && (
            <div className="panel claim-panel">
              <SightingForm itemId={item._id} />
            </div>
          )}

          {!user && item.kind === "lost" && item.status === "open" && (
            <div className="panel claim-panel">
              <p className="claim-note">
                <span className="claim-note-icon" aria-hidden="true">
                  🔐
                </span>
                <span>
                  <Link to="/login">Log in</Link> if you think you found this item.
                </span>
              </p>
            </div>
          )}
        </div>
      </div>

      {canSeeClaims && <ClaimsList itemId={item._id} isAdmin={user.isAdmin} onChanged={load} />}
      {canSeeSightings && <SightingsList itemId={item._id} canMessage={Boolean(isReporter)} />}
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
    return (
      <p className="success">
        ✅ Claim sent. The admin will check it and contact you.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="claim-form">
      <h3>
        <span aria-hidden="true">🙋</span> Claim this item
      </h3>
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
        placeholder="e.g. A small scratch on the left corner and a blue sticker inside."
        value={proofText}
        onChange={(e) => setProofText(e.target.value)}
      />
      <label className="mini-upload">
        <span aria-hidden="true">📎</span>
        {proofPhoto ? proofPhoto.name : "Add photo proof (optional)"}
        <input
          id="proofPhoto"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => setProofPhoto(e.target.files[0] || null)}
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn claim-submit" disabled={busy}>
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
      <h2>
        <span aria-hidden="true">📨</span> Claim requests{" "}
        <span className="count-pill">{claims.length}</span>
      </h2>
      {claims.map((c) => (
        <div className="claim claim-card" key={c._id}>
          <div className="claim-head">
            <span className="avatar" aria-hidden="true">
              {(c.claimant?.name || "?").charAt(0).toUpperCase()}
            </span>
            <div className="claim-who">
              <strong>{c.claimant?.name}</strong>
              <span className="muted small">{c.claimant?.email}</span>
            </div>
            <Badge type={c.status}>{c.status}</Badge>
          </div>
          <p className="claim-proof">{c.proofText}</p>
          {c.proofPhoto && (
            <a href={c.proofPhoto} target="_blank" rel="noreferrer">
              <img className="proof-photo" src={c.proofPhoto} alt="Proof" />
            </a>
          )}
          <div className="claim-actions">
            {isAdmin && c.status === "pending" && (
              <>
                <button className="btn btn-small" onClick={() => decide(c._id, "approved")}>
                  ✓ Approve
                </button>
                <button className="btn btn-small btn-danger" onClick={() => decide(c._id, "rejected")}>
                  ✕ Reject
                </button>
              </>
            )}
            {!isAdmin && (
              <Link
                to={`/messages?item=${itemId}&with=${c.claimant?._id}`}
                className="btn btn-small btn-outline"
              >
                💬 Message
              </Link>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}

function SightingForm({ itemId }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/items/${itemId}/sightings`, { method: "POST", body: { message } });
      setDone(true);
      window.dispatchEvent(new Event("lnf:refresh"));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return <p className="success">🙌 Thanks! The owner has been told. You can chat in Messages.</p>;
  }

  return (
    <form onSubmit={submit} className="claim-form">
      <h3>
        <span aria-hidden="true">🔎</span> I think I found this
      </h3>
      <p className="muted small">
        Tell the owner where you saw it or what you found. Only the owner and admin can see this.
      </p>
      <label className="label" htmlFor="sightingText">
        Message to the owner
      </label>
      <textarea
        id="sightingText"
        className="input"
        rows={3}
        required
        maxLength={500}
        placeholder="e.g. I saw a black bag near the library gate this morning."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      {error && <p className="error">{error}</p>}
      <button className="btn claim-submit" disabled={busy}>
        {busy ? "Sending..." : "Send to owner"}
      </button>
    </form>
  );
}

function SightingsList({ itemId, canMessage }) {
  const [sightings, setSightings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/items/${itemId}/sightings`)
      .then((data) => setSightings(data.sightings || []))
      .catch((err) => setError(err.message));
  }, [itemId]);

  if (error || sightings.length === 0) return null;

  return (
    <section className="panel claims-panel">
      <h2>
        <span aria-hidden="true">🔎</span> &quot;I think I found this&quot; messages{" "}
        <span className="count-pill">{sightings.length}</span>
      </h2>
      {sightings.map((s) => (
        <div className="claim claim-card" key={s._id}>
          <div className="claim-head">
            <span className="avatar" aria-hidden="true">
              {(s.finder?.name || "?").charAt(0).toUpperCase()}
            </span>
            <div className="claim-who">
              <strong>{s.finder?.name || "Someone"}</strong>
              <span className="muted small">{formatDate(s.createdAt)}</span>
            </div>
          </div>
          <p className="claim-proof">{s.message}</p>
          {canMessage && (
            <div className="claim-actions">
              <Link
                to={`/messages?item=${itemId}&with=${s.finder?._id}`}
                className="btn btn-small btn-outline"
              >
                💬 Message
              </Link>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
