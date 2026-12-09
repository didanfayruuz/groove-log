import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Disc3,
  Library,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { Album } from "@/types/api";
import AlbumCover from "@/components/shared/AlbumCover";
import { Skeleton } from "@/components/ui/skeleton";
import heroImg from "@/assets/hero.png";

interface ExploreHeroProps {
  featuredAlbums?: Album[];
  spotlightAlbum?: Album | null;
  isLoadingAlbums?: boolean;
}

const TOTAL_SLIDES = 3;
const AUTO_PLAY_MS = 6500;

const HERO_BADGE_CLASS =
  "inline-flex w-fit items-center gap-1.5 rounded-full border border-brand/30 bg-brand/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Discover Catalog",
    description:
      "Search albums, browse tracklists, and inspect Vinyl, CD, Cassette, or Digital editions.",
    icon: Search,
  },
  {
    step: "02",
    title: "Log Your Library",
    description:
      "Organize records you own or have listened to, and keep track of releases on your wishlist.",
    icon: Library,
  },
  {
    step: "03",
    title: "Rate & Connect",
    description:
      "Score albums with half-star ratings, publish reviews, and follow fellow music curators.",
    icon: Star,
  },
] as const;

export default function ExploreHero({
  featuredAlbums = [],
  spotlightAlbum = null,
  isLoadingAlbums = false,
}: ExploreHeroProps) {
  const { user, isLoading: authLoading } = useAuth();
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const collageAlbums = useMemo(
    () => featuredAlbums.slice(0, 6),
    [featuredAlbums]
  );

  const activeSpotlight = spotlightAlbum ?? featuredAlbums[0] ?? null;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES);
    }, AUTO_PLAY_MS);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const goPrev = () => {
    setActiveSlide((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
  };

  const goNext = () => {
    setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES);
  };

  if (authLoading) {
    return <Skeleton className="h-80 w-full rounded-2xl" />;
  }

  const displayName = user?.displayName?.trim() || user?.username;
  const spotlightBackdrop =
    activeSpotlight?.coverUrl || activeSpotlight?.fallbackCoverUrl || heroImg;
  const spotlightArtists =
    activeSpotlight?.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="GrooveLog highlights"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="group relative overflow-hidden rounded-2xl border border-navy-800 bg-navy-950 text-white shadow-sm"
    >
      <div className="relative min-h-77.5 sm:min-h-82.5">
        {/* SLIDE 1: Intro + Kolase Cover Album */}
        {activeSlide === 0 && (
          <div className="relative flex min-h-77.5 items-center sm:min-h-82.5">
            <img
              src={heroImg}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
            />
            <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-navy-950 via-navy-950/90 to-navy-900/70" />

            <div className="relative z-10 grid w-full grid-cols-1 items-center gap-8 px-6 pb-14 pt-8 sm:px-10 md:grid-cols-12 md:px-14 md:py-12">
              <div className="space-y-4 md:col-span-7">
                <span className={HERO_BADGE_CLASS}>
                  <Disc3 size={13} />
                  {user ? `Welcome back, ${displayName}` : "Music Catalog & Community"}
                </span>

                <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                  Track every record you spin. Save those you want to own.
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  Discover albums, document your Vinyl and CD editions, and share
                  honest reviews with fellow music collectors.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {user ? (
                    <>
                      <Link
                        to="/library"
                        className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
                      >
                        My Library
                        <ArrowRight size={16} />
                      </Link>
                      <Link
                        to="/catalog"
                        className="rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
                      >
                        Explore Catalog
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/register"
                        className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
                      >
                        Sign up
                        <ArrowRight size={16} />
                      </Link>
                      <Link
                        to="/catalog"
                        className="rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
                      >
                        Explore Catalog
                      </Link>
                    </>
                  )}
                </div>
              </div>

              <div className="hidden md:col-span-5 md:block">
                {isLoadingAlbums ? (
                  <div className="grid grid-cols-3 gap-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <Skeleton
                        key={idx}
                        className="aspect-square w-full rounded-xl bg-white/10"
                      />
                    ))}
                  </div>
                ) : collageAlbums.length > 0 ? (
                  <div className="grid grid-cols-3 gap-3">
                    {collageAlbums.map((album) => (
                      <Link
                        key={album.id}
                        to={`/albums/${album.id}`}
                        title={`${album.title} — ${
                          album.artists.map((a) => a.name).join(", ") || "Unknown Artist"
                        }`}
                        className="group/cover aspect-square overflow-hidden rounded-xl bg-navy-900 ring-1 ring-white/15 transition duration-300 hover:-translate-y-1 hover:ring-brand"
                      >
                        <AlbumCover
                          key={album.id}
                          album={album}
                          iconSize={28}
                          className="h-full w-full object-cover transition duration-300 group-hover/cover:scale-105"
                        />
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 2: Featured Album Spotlight */}
        {activeSlide === 1 && (
          <div className="relative flex min-h-77.5 items-center sm:min-h-82.5">
            <img
              src={spotlightBackdrop}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-xl"
            />
            <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-navy-950/95 via-navy-950/85 to-navy-900/75" />

            <div className="relative z-10 flex w-full flex-col items-start gap-6 px-6 pb-14 pt-8 sm:flex-row sm:items-center sm:px-10 md:gap-9 md:px-14 md:py-12">
              {activeSpotlight ? (
                <>
                  <Link
                    to={`/albums/${activeSpotlight.id}`}
                    className="h-36 w-36 shrink-0 overflow-hidden rounded-xl bg-navy-900 shadow-2xl ring-1 ring-white/20 transition hover:scale-[1.02] sm:h-48 sm:w-48"
                  >
                    <AlbumCover
                      key={activeSpotlight.id}
                      album={activeSpotlight}
                      iconSize={48}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={HERO_BADGE_CLASS}>
                        <Sparkles size={13} />
                        Featured Spotlight
                      </span>
                      {activeSpotlight.releaseYear && (
                        <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                          {activeSpotlight.releaseYear}
                        </span>
                      )}
                      {activeSpotlight.formats?.[0] && (
                        <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                          {activeSpotlight.formats[0]}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h2 className="line-clamp-2 text-2xl font-bold tracking-tight sm:text-3xl">
                        {activeSpotlight.title}
                      </h2>
                      <p className="truncate text-sm font-medium text-slate-300 sm:text-base">
                        {spotlightArtists}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-gold">
                        <Star size={15} className="fill-current" />
                        {activeSpotlight.averageRating !== null
                          ? activeSpotlight.averageRating.toFixed(1)
                          : "No ratings yet"}
                      </span>
                      {activeSpotlight.reviewCount > 0 && (
                        <span className="text-xs text-slate-300">
                          ({activeSpotlight.reviewCount}{" "}
                          {activeSpotlight.reviewCount === 1 ? "review" : "reviews"})
                        </span>
                      )}
                      {activeSpotlight.genres.slice(0, 3).map((genre) => (
                        <span
                          key={genre}
                          className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-xs capitalize text-slate-200"
                        >
                          {genre}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to={`/albums/${activeSpotlight.id}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
                      >
                        View Album
                        <ArrowRight size={16} />
                      </Link>
                      <Link
                        to="/catalog"
                        className="rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
                      >
                        Browse Catalog
                      </Link>
                    </div>
                  </div>
                </>
              ) : (
                <div className="max-w-2xl space-y-4">
                  <span className={HERO_BADGE_CLASS}>
                    <Sparkles size={13} />
                    Featured Spotlight
                  </span>
                  <h2 className="text-2xl font-bold sm:text-3xl">
                    Explore physical &amp; digital releases from MusicBrainz
                  </h2>
                  <p className="text-sm text-slate-300 sm:text-base">
                    Browse thousands of albums, check pressing details, and add your
                    favorites to your personal library.
                  </p>
                  <Link
                    to="/catalog"
                    className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
                  >
                    Open Music Catalog
                    <ArrowRight size={16} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SLIDE 3: How GrooveLog Works */}
        {activeSlide === 2 && (
          <div className="relative flex min-h-77.5 items-center sm:min-h-82.5">
            <img
              src={heroImg}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15"
            />
            <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-navy-950 via-navy-950/95 to-navy-900/85" />

            <div className="relative z-10 w-full space-y-5 px-6 pb-14 pt-8 sm:px-10 md:px-14 md:py-10">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div className="space-y-2.5">
                  <span className={HERO_BADGE_CLASS}>
                    <Compass size={13} />
                    How GrooveLog Works
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Start your music journal in 3 simple steps
                  </h2>
                </div>

                <Link
                  to={user ? "/library" : "/register"}
                  className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-brand transition hover:text-white"
                >
                  {user ? "Go to My Library" : "Create Your Account"}
                  <ArrowRight size={15} />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                {HOW_IT_WORKS_STEPS.map(({ step, title, description, icon: Icon }) => (
                  <div
                    key={step}
                    className="rounded-xl border border-white/10 bg-white/6 p-4 backdrop-blur-xs"
                  >
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand/20 text-brand">
                        <Icon size={16} />
                      </span>
                      <span className="text-xs font-bold tracking-wider text-slate-400">
                        {step}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tombol Prev / Next */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous slide"
        className="absolute left-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-navy-950/70 text-white opacity-0 backdrop-blur-xs transition hover:bg-navy-900 group-hover:opacity-100 focus:opacity-100 md:inline-flex"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        onClick={goNext}
        aria-label="Next slide"
        className="absolute right-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-navy-950/70 text-white opacity-0 backdrop-blur-xs transition hover:bg-navy-900 group-hover:opacity-100 focus:opacity-100 md:inline-flex"
      >
        <ChevronRight size={18} />
      </button>

      {/* 3 Titik Indikator Slide */}
      <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
        {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
          const isActive = idx === activeSlide;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={isActive ? "true" : undefined}
              className={`h-2 rounded-full transition-all ${
                isActive
                  ? "w-7 bg-white"
                  : "w-2 bg-white/40 hover:bg-white/70"
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}