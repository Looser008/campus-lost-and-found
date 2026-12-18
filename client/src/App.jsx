import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import Item from "./pages/Item.jsx";
import Report from "./pages/Report.jsx";
import Login from "./pages/Login.jsx";
import MyClaims from "./pages/MyClaims.jsx";
import Admin from "./pages/Admin.jsx";
import Messages from "./pages/Messages.jsx";
import { useAuth } from "./AuthContext.jsx";

function Protected({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="container muted">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !user.isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/items/:id" element={<Item />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/report"
            element={
              <Protected>
                <Report />
              </Protected>
            }
          />
          <Route
            path="/messages"
            element={
              <Protected>
                <Messages />
              </Protected>
            }
          />
          <Route
            path="/my-claims"
            element={
              <Protected>
                <MyClaims />
              </Protected>
            }
          />
          <Route
            path="/admin"
            element={
              <Protected adminOnly>
                <Admin />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">Campus Lost &amp; Found</footer>
    </>
  );
}
