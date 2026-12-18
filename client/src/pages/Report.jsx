import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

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

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function Report() {
  const navigate = useNavigate();
  const [kind, setKind] = useState("found");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [place, setPlace] = useState("");
  const [date, setDate] = useState(today());
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  return (
    <div className="form-page">
      <h1>Report an item</h1>
      <p className="muted">Tell others what you lost or what you found.</p>

      <form className="form-card" onSubmit={submit}>
        <div className="kind-toggle">
          <button
            type="button"
            className={kind === "found" ? "active" : ""}
            onClick={() => setKind("found")}
          >
            I found it
          </button>
          <button
            type="button"
            className={kind === "lost" ? "active" : ""}
            onClick={() => setKind("lost")}
          >
            I lost it
          </button>
        </div>

        <label className="label" htmlFor="title">Title</label>
        <input
          id="title"
          className="input"
          required
          maxLength={100}
          placeholder="e.g. Black wallet with blue stripe"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <label className="label" htmlFor="description">Description</label>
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

        <div className="row">
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select
              id="category"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="date">Date</label>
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

        <label className="label" htmlFor="place">Place</label>
        <input
          id="place"
          className="input"
          required
          maxLength={120}
          placeholder="e.g. Library, 2nd floor"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
        />

        <label className="label" htmlFor="photo">Photo (optional, under 5 MB)</label>
        <input
          id="photo"
          type="file"
          accept="image/*"
          onChange={(e) => setPhoto(e.target.files[0] || null)}
        />

        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? "Saving..." : "Post item"}
        </button>
      </form>
    </div>
  );
}
