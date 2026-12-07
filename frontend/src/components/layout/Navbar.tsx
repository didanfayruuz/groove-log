import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import logo from "@/assets/logo-footer.svg";
import UserAvatar from "@/components/shared/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isStaff = user?.role === "admin" || user?.role === "moderator";

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? "text-brand" : "text-slate-300 hover:text-white";

  return (
    <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center">
          <img src={logo} alt="GrooveLog" className="h-8 w-auto" />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-6 text-sm md:flex">
          <NavLink to="/" end className={linkClass}>
            Explore
          </NavLink>
          <NavLink to="/catalog" className={linkClass}>
            Catalog
          </NavLink>
          <NavLink to="/community" className={linkClass}>
            Community
          </NavLink>
          {user && (
            <NavLink to="/library" className={linkClass}>
              My Library
            </NavLink>
          )}
          {isStaff && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        {/* Desktop Auth / Profile Actions */}
        <div className="hidden items-center gap-3 text-sm md:flex">
          {user ? (
            <>
              <Link to="/profile" className="flex items-center gap-2" aria-label="My Profile">
                <UserAvatar
                  username={user.username}
                  displayName={user.displayName}
                  avatarUrl={user.avatarUrl}
                  size="sm"
                  className="bg-brand text-navy-950"
                />
              </Link>
              <button onClick={handleLogout} className="text-slate-300 hover:text-white">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-slate-300 hover:text-white">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-brand px-4 py-2 font-medium text-navy-950 hover:bg-brand-dark"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Navigation Dropdown (< 768px) */}
        <div className="flex items-center gap-2 md:hidden">
          {user && (
            <Link to="/profile" aria-label="My Profile" className="flex items-center">
              <UserAvatar
                username={user.username}
                displayName={user.displayName}
                avatarUrl={user.avatarUrl}
                size="sm"
                className="bg-brand text-navy-950"
              />
            </Link>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-navy-800 text-slate-300 transition hover:bg-navy-800 hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="w-56 border border-navy-800 bg-navy-900 p-1.5 text-slate-200 shadow-xl"
            >
              <DropdownMenuLabel className="text-xs text-slate-400">
                Navigation
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => navigate("/")}
                className="cursor-pointer focus:bg-navy-800 focus:text-white"
              >
                Explore
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate("/catalog")}
                className="cursor-pointer focus:bg-navy-800 focus:text-white"
              >
                Catalog
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate("/community")}
                className="cursor-pointer focus:bg-navy-800 focus:text-white"
              >
                Community
              </DropdownMenuItem>

              {user && (
                <DropdownMenuItem
                  onClick={() => navigate("/library")}
                  className="cursor-pointer focus:bg-navy-800 focus:text-white"
                >
                  My Library
                </DropdownMenuItem>
              )}

              {isStaff && (
                <DropdownMenuItem
                  onClick={() => navigate("/admin")}
                  className="cursor-pointer text-brand focus:bg-navy-800 focus:text-brand"
                >
                  Admin
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator className="bg-navy-800" />

              {user ? (
                <>
                  <DropdownMenuItem
                    onClick={() => navigate("/profile")}
                    className="cursor-pointer focus:bg-navy-800 focus:text-white"
                  >
                    Profile ({user.displayName?.trim() || user.username})
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={handleLogout}
                    className="cursor-pointer"
                  >
                    Log out
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem
                    onClick={() => navigate("/login")}
                    className="cursor-pointer focus:bg-navy-800 focus:text-white"
                  >
                    Log in
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate("/register")}
                    className="cursor-pointer font-semibold text-brand focus:bg-navy-800 focus:text-brand"
                  >
                    Sign up
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}