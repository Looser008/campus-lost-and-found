import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { formatDate } from "../components/ItemCard.jsx";

const CATEGORIES = [
  { name: "Electronics", emoji: "🎧" },
  { name: "Wallet", emoji: "👛" },
  { name: "ID Card", emoji: "🪪" },
  { name: "Keys", emoji: "🔑" },
  { name: "Books", emoji: "📚" },
  { name: "Bag", emoji: "🎒" },
  { name: "Clothing", emoji: "👕" },
  { name: "Other", emoji: "📦" },
];

const MAX_PHOTO_MB = 5;

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function Report() {
  const navigate = useNavigate();
  const [kind, setKind] = useState("found");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0].name);
  const [place, setPlace] = useState("");
  const [date, setDate] = useState(today());
  const [photo, setPhoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!photo) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function pickPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setPhotoError(`Photo must be under ${MAX_PHOTO_MB} MB.`);
      return;
    }
    setPhotoError("");
    setPhoto(file);
  }

  function clearPhoto() {
    setPhoto(null);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("kind", kind);
      form.append("title", title);
      form.append("description", description);
      form.append("category", category);
      form.append("place", place);
      form.append("date", date);
      if (photo) form.append("photo", photo);

      const data = await api("/items", { method: "POST", body: form });
      navigate(`/items/${data.item._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const categoryEmoji = CATEGORIES.find((c) => c.name === category)?.emoji || "📦";

  return (
    <div className="report-page">
      <div className="report-head">
        <span className="eyebrow">Post an item</span>
        <h1>Report an item</h1>
        <p className="muted">
          Tell others what you lost or what you found. Clear details help the right person find
          it faster.
        </p>
      </div>

      <div className="report-layout">
        <form className="form-card report-form" onSubmit={submit}>
          <div className="kind-toggle-rich" role="group" aria-label="Item type">
            <button
              type="button"
              className={`${kind === "found" ? "active" : ""}`}
              onClick={() => setKind("found")}
            >
              <span className="kind-emoji">🔍</span>
              <span className="kind-title">I found it</span>
              <span className="kind-sub">You picked it up. The owner can claim it.</span>
            </button>
            <button
              type="button"
              className={`lost ${kind === "lost" ? "active" : ""}`}
              onClick={() => setKind("lost")}
            >
              <span className="kind-emoji">🎒</span>
              <span className="kind-title">I lost it</span>
              <span className="kind-sub">You lost it. Others can help you find it.</span>
            </button>
          </div>

          <div className="form-section">
            <h3 className="section-title">
              <span className="step">1</span> Item details
            </h3>
            <div className="label-row">
              <label className="label" htmlFor="title">
                Title
              </label>
              <span className="counter">{title.length}/100</span>
            </div>
            <input
              id="title"
              className="input"
              required
              maxLength={100}
              placeholder="e.g. Black wallet with blue stripe"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <div className="label-row">
              <label className="label" htmlFor="description">
                Description
              </label>
              <span className="counter">{description.length}/1000</span>
            </div>
            <textarea
              id="description"
              className="input"
              rows={4}
              required
              maxLength={1000}
              placeholder="Color, brand, marks, and what is inside."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-section">
            <h3 className="section-title">
              <span className="step">2</span> Category
            </h3>
            <p className="section-hint">Pick the closest match. It helps people filter items.</p>
            <div className="cat-grid" role="group" aria-label="Category">
              {CATEGORIES.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`cat-btn ${category === c.name ? "active" : ""}`}
                  onClick={() => setCategory(c.name)}
                  aria-pressed={category === c.name}
                >
                  <span className="cat-emoji" aria-hidden="true">
                    {c.emoji}
                  </span>
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="form-section">
            <h3 className="section-title">
              <span className="step">3</span> Where and when
            </h3>
            <div className="row">
              <div>
                <label className="label" htmlFor="place">
                  Place
                </label>
                <input
                  id="place"
                  className="input"
                  required
                  maxLength={120}
                  placeholder="e.g. Library, 2nd floor"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="date">
                  Date
                </label>
                <input
                  id="date"
                  className="input"
                  type="date"
                  required
                  max={today()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3 className="section-title">
              <span className="step">4</span> Add a photo
            </h3>
            <p className="section-hint">Optional, but items with a photo get found much faster.</p>
            {previewUrl ? (
              <div className="photo-preview">
                <img src={previewUrl} alt="Item preview" />
                <div className="photo-actions">
                  <label className="btn btn-small btn-outline">
                    Change photo
                    <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
                  </label>
                  <button type="button" className="btn btn-small btn-ghost" onClick={clearPhoto}>
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label className="photo-drop">
                <span className="photo-icon" aria-hidden="true">
                  📷
                </span>
                <span className="photo-drop-title">Click to add a photo</span>
                <span className="muted small">JPG or PNG, under {MAX_PHOTO_MB} MB</span>
                <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
              </label>
            )}
            {photoError && <p className="error">{photoError}</p>}
          </div>

          {error && <p className="error">{error}</p>}
          <button className="btn post-btn" disabled={busy}>
            {busy ? "Posting..." : kind === "found" ? "Post found item" : "Post lost item"}
          </button>
        </form>

        <aside className="report-aside">
          <div className="preview-card">
            <div className="preview-label">Live preview</div>
            <div className="preview-photo">
              {previewUrl ? (
                <img src={previewUrl} alt="" />
              ) : (
                <span aria-hidden="true">{categoryEmoji}</span>
              )}
              <span className={`tag tag-${kind}`}>{kind === "lost" ? "Lost" : "Found"}</span>
            </div>
            <div className="preview-body">
              <h3>{title.trim() || "Your item title"}</h3>
              <p className="muted small">
                {category} &middot; {place.trim() || "Place"}
              </p>
              <p className="muted small">{formatDate(date)}</p>
            </div>
          </div>

          <div className="tips-card">
            <h3>Tips for a good post</h3>
            <ul>
              <li>Write marks and colors only the owner would know.</li>
              <li>Keep one private detail out, so you can check claims.</li>
              <li>Add a clear photo in good light.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
