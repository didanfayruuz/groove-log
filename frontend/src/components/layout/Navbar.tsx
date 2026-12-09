import { useState, type FormEvent } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, Search } from "lucide-react";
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
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const isStaff = user?.role === "admin" || user?.role === "moderator";

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/catalog?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/catalog");
    }
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "font-semibold text-white transition-colors"
      : "font-medium text-slate-300 transition-colors hover:text-white";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-navy-800 bg-navy-950/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-360 items-center justify-between gap-6 px-4 sm:px-6 lg:px-10">
        {/* Kiri: Logo + Navigasi (digabung supaya tidak melayang di tengah) */}
        <div className="flex items-center gap-8 lg:gap-10">
          <Link to="/" className="flex shrink-0 items-center">
            <img
              src={logo}
              alt="GrooveLog"
              className="h-10 w-auto object-contain sm:h-11"
            />
          </Link>

          <nav className="hidden items-center gap-7 text-sm md:flex">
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
        </div>

        {/* Kanan: Search Bar + Avatar / Tombol Auth */}
        <div className="hidden items-center gap-4 text-sm md:flex">
          <form onSubmit={handleSearch} className="relative w-64 lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search albums, artists..."
              aria-label="Search albums or artists"
              className="h-9 w-full rounded-full border border-navy-800 bg-navy-900/90 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 transition focus:border-brand focus:outline-none"
            />
          </form>

          {user ? (
            <Link
              to="/profile"
              className="flex shrink-0 items-center rounded-full ring-2 ring-transparent transition hover:ring-brand/60"
              aria-label="My Profile"
              title={user.displayName?.trim() || user.username}
            >
              <UserAvatar
                username={user.username}
                displayName={user.displayName}
                avatarUrl={user.avatarUrl}
                size="md"
                className="bg-brand text-navy-950"
              />
            </Link>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="rounded-md bg-slate-200 px-4 py-1.5 font-medium text-navy-950 transition hover:bg-white"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-brand px-4 py-1.5 font-medium text-white transition hover:bg-brand-dark"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Navigation (< 768px) */}
        <div className="flex items-center gap-2.5 md:hidden">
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
              className="w-60 border border-navy-800 bg-navy-900 p-2 text-slate-200 shadow-xl"
            >
              <form onSubmit={handleSearch} className="relative mb-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search catalog..."
                  className="h-8 w-full rounded-full border border-navy-800 bg-navy-950 pl-9 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-brand focus:outline-none"
                />
              </form>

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
                <DropdownMenuItem
                  onClick={() => navigate("/profile")}
                  className="cursor-pointer focus:bg-navy-800 focus:text-white"
                >
                  Profile ({user.displayName?.trim() || user.username})
                </DropdownMenuItem>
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