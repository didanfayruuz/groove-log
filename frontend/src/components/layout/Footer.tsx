import { Link } from "react-router-dom";
import logo from "@/assets/logo-footer.svg";

const muted = "text-slate-400";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-navy-800 bg-navy-950 text-sm text-slate-300">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Kolom Brand & Deskripsi */}
          <div className="md:col-span-4 lg:col-span-3">
            <Link to="/" className="inline-flex items-center">
              <img
                src={logo}
                alt="GrooveLog"
                className="h-14 w-auto object-contain sm:h-16"
              />
            </Link>
            <p className={`mt-4 max-w-xs leading-relaxed ${muted}`}>
              The media database for music collectors, audiophiles, and album
              enthusiasts worldwide.
            </p>
          </div>

          {/* Kolom Catalog */}
          <div className="md:col-span-2 lg:col-span-3">
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">
              Catalog
            </h4>
            <ul className={`space-y-2.5 ${muted}`}>
              <li>
                <Link to="/catalog" className="transition hover:text-white">
                  Release Groups
                </Link>
              </li>
              <li>Artist Index</li>
              <li>Record Labels</li>
              <li>Year in Music</li>
            </ul>
          </div>

          {/* Kolom Community */}
          <div className="md:col-span-3">
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">
              Community
            </h4>
            <ul className={`space-y-2.5 ${muted}`}>
              <li>Collector Lists</li>
              <li>
                <Link to="/community" className="transition hover:text-white">
                  Recent Reviews
                </Link>
              </li>
              <li>Leaderboards</li>
              <li>Guidelines</li>
            </ul>
          </div>

          {/* Kolom System & API */}
          <div className="md:col-span-3">
            <h4 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white">
              System & API
            </h4>
            <ul className={`space-y-2.5 ${muted}`}>
              <li>MusicBrainz Sync</li>
              <li>Cover Art Archive</li>
              <li>Terms & Privacy</li>
              <li>
                <Link to="/admin" className="transition hover:text-white">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div
          className={`mt-12 flex flex-col justify-between gap-2 border-t border-navy-800 pt-6 text-xs md:flex-row ${muted}`}
        >
          <p>© {new Date().getFullYear()} GrooveLog. All rights reserved.</p>
          <p>Metadata powered by MusicBrainz API & Cover Art Archive.</p>
        </div>
      </div>
    </footer>
  );
}