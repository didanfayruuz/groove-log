import { Link, NavLink, useNavigate } from "react-router-dom";
import { Disc3 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? "text-brand" : "text-slate-300 hover:text-white";

  return (
    <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold">
          <Disc3 className="text-brand" />
          GrooveLog
        </Link>

        <nav className="hidden items-center gap-6 text-sm md:flex">
          <NavLink to="/" end className={linkClass}>Explore</NavLink>
          <NavLink to="/catalog" className={linkClass}>Catalog</NavLink>
          <NavLink to="/community" className={linkClass}>Community</NavLink>
          {user && <NavLink to="/library" className={linkClass}>My Library</NavLink>}
        </nav>

        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <Link to="/profile" className="flex items-center gap-2">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.username}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand font-semibold text-navy-950">
                    {user.username[0].toUpperCase()}
                  </span>
                )}
              </Link>
              <button onClick={handleLogout} className="text-slate-300 hover:text-white">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-slate-300 hover:text-white">Log in</Link>
              <Link
                to="/register"
                className="rounded-md bg-brand px-4 py-2 font-medium text-navy-950 hover:bg-brand-dark"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}