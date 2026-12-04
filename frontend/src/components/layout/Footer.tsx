import { Link } from "react-router-dom";
import logo from "@/assets/logo-footer.svg";

const muted = "text-slate-400";

export default function Footer() {
  return (
    <footer className="mt-20 bg-navy-900 text-sm text-slate-300">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Link to="/" className="inline-block">
              <img src={logo} alt="GrooveLog" className="h-10 w-auto" />
            </Link>
            <p className={`mt-4 max-w-xs ${muted}`}>
              The media database for music collectors, audiophiles, and album enthusiasts worldwide.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">Catalog</h4>
            <ul className={`space-y-2 ${muted}`}>
              <li><Link to="/catalog" className="hover:text-white">Release Groups</Link></li>
              <li>Artist Index</li>
              <li>Record Labels</li>
              <li>Year in Music</li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">Community</h4>
            <ul className={`space-y-2 ${muted}`}>
              <li>Collector Lists</li>
              <li><Link to="/community" className="hover:text-white">Recent Reviews</Link></li>
              <li>Leaderboards</li>
              <li>Guidelines</li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">System & API</h4>
            <ul className={`space-y-2 ${muted}`}>
              <li>MusicBrainz Sync</li>
              <li>Cover Art Archive</li>
              <li>Terms & Privacy</li>
              <li><Link to="/admin" className="hover:text-white">Admin Portal</Link></li>
            </ul>
          </div>
        </div>

        <div className={`mt-10 flex flex-col justify-between gap-2 border-t border-navy-800 pt-6 text-xs md:flex-row ${muted}`}>
          <p>© {new Date().getFullYear()} GrooveLog. All rights reserved.</p>
          <p>Metadata powered by MusicBrainz API & Cover Art Archive.</p>
        </div>
      </div>
    </footer>
  );
}