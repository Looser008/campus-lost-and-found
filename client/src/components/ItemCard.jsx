import { Link } from "react-router-dom";

export function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function Badge({ type, children }) {
  return <span className={`badge badge-${type}`}>{children}</span>;
}

export default function ItemCard({ item }) {
  return (
    <Link to={`/items/${item._id}`} className="card">
      <div className="card-photo">
        {item.photo ? (
          <img src={item.photo} alt={item.title} loading="lazy" />
        ) : (
          <div className="no-photo">No photo</div>
        )}
        <span className={`tag tag-${item.kind}`}>{item.kind === "lost" ? "Lost" : "Found"}</span>
      </div>
      <div className="card-body">
        <h3>{item.title}</h3>
        <p className="muted small">
          {item.category} &middot; {item.place}
        </p>
        <p className="muted small">{formatDate(item.date)}</p>
        {item.status !== "open" && (
          <Badge type={item.status}>{item.status === "claimed" ? "Claimed" : "Returned"}</Badge>
        )}
      </div>
    </Link>
  );
}
