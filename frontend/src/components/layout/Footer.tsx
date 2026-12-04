import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-navy-800 py-8 text-sm text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 md:flex-row">
        <p>© {new Date().getFullYear()} GrooveLog</p>
        <div className="flex gap-6">
          <Link to="/catalog" className="hover:text-white">Catalog</Link>
          <Link to="/community" className="hover:text-white">Community</Link>
          <Link to="/admin" className="hover:text-white">Admin Portal</Link>
        </div>
      </div>
    </footer>
  );
}