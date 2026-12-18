import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

function notifTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notifRef = useRef(null);

  const [theme, setTheme] = useState(() => localStorage.getItem("lnf_theme") || "light");
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotif, setUnreadNotif] = useState(0);
  const [unreadMsg, setUnreadMsg] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("lnf_theme", theme);
  }, [theme]);

  const refresh = useCallback(() => {
    if (!user) {
      setNotifications([]);
      setUnreadNotif(0);
      setUnreadMsg(0);
      return;
    }
    api("/notifications")
      .then((data) => {
        setNotifications(data.notifications || []);
        setUnreadNotif(data.unread || 0);
      })
      .catch(() => {});
    api("/messages/threads")
      .then((data) => {
        setUnreadMsg((data.threads || []).reduce((sum, t) => sum + (t.unread || 0), 0));
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh, location.pathname]);

  useEffect(() => {
    const timer = setInterval(refresh, 20000);
    window.addEventListener("lnf:refresh", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("lnf:refresh", refresh);
    };
  }, [refresh]);

  useEffect(() => {
    function onDown(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function handleLogout() {
    logout();
    setOpen(false);
    navigate("/");
  }

  async function markAllRead() {
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
    setUnreadNotif(0);
    try {
      await api("/notifications/read", { method: "PATCH" });
    } catch {
      // Keep the UI as it is.
    }
  }

  async function openNotification(n) {
    setOpen(false);
    if (!n.read) {
      setNotifications((list) => list.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      setUnreadNotif((count) => Math.max(0, count - 1));
      api(`/notifications/${n._id}/read`, { method: "PATCH" }).catch(() => {});
    }
    if (n.link) navigate(n.link);
  }

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2.4" />
              <path d="M15.6 15.6 21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </span>
          Lost <span>&amp;</span> Found
        </Link>
        <nav className="nav-links">
          <NavLink to="/" end>
            Browse
          </NavLink>
          {user && <NavLink to="/report">Report item</NavLink>}
          {user && (
            <NavLink to="/messages">
              Messages
              {unreadMsg > 0 && <span className="nav-badge">{unreadMsg}</span>}
            </NavLink>
          )}
          {user && <NavLink to="/my-claims">My claims</NavLink>}
          {user?.isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="nav-user">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>

          {user ? (
            <>
              <div className="notif-wrap" ref={notifRef}>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setOpen((v) => !v)}
                  aria-label="Notifications"
                  aria-expanded={open}
                  title="Notifications"
                >
                  🔔
                  {unreadNotif > 0 && (
                    <span className="icon-badge">{unreadNotif > 9 ? "9+" : unreadNotif}</span>
                  )}
                </button>
                {open && (
                  <div className="notif-panel">
                    <div className="notif-head">
                      <strong>Notifications</strong>
                      {unreadNotif > 0 && (
                        <button type="button" className="link-btn" onClick={markAllRead}>
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="muted small notif-empty">No notifications yet.</p>
                    ) : (
                      <div className="notif-list">
                        {notifications.map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            className={`notif-item ${n.read ? "" : "unread"}`}
                            onClick={() => openNotification(n)}
                          >
                            <span className="notif-dot" aria-hidden="true" />
                            <span className="notif-body">
                              <span className="notif-text">{n.text}</span>
                              <span className="muted small">{notifTime(n.createdAt)}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <span className="nav-name">{user.name}</span>
              <button className="btn btn-small btn-ghost" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-small">
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
