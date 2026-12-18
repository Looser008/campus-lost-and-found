import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand">
          Lost <span>&amp;</span> Found
        </Link>
        <nav className="nav-links">
          <NavLink to="/" end>
            Browse
          </NavLink>
          {user && <NavLink to="/report">Report item</NavLink>}
          {user && <NavLink to="/my-claims">My claims</NavLink>}
          {user?.isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              <span className="nav-name">{user.name}</span>
              <button className="btn btn-ghost" onClick={handleLogout}>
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
