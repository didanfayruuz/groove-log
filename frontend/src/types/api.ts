// ===== Umum =====
export type Role = "user" | "moderator" | "admin";
export type Visibility = "public" | "private";

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type CatalogStatus =
  | "SUCCESS"
  | "SUCCESS_EMPTY"
  | "PARTIAL"
  | "STALE_CACHE"
  | "PROVIDER_UNAVAILABLE"
  | "RATE_LIMITED"
  | "INVALID_QUERY";

export type AlbumCategory = "albums_eps" | "albums" | "eps" | "live" | "compilations" | "all";

export interface ArtistCandidate {
  mbid: string;
  name: string;
  disambiguation: string | null;
  score: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  external?: "skipped" | "cached" | "fresh" | "unavailable";
  // Diisi hanya oleh GET /albums
  category?: AlbumCategory;
  status?: CatalogStatus;
  message?: string | null;
  providers?: { musicbrainz: string; theaudiodb: string };
  artist?: ArtistCandidate | null;
  artistCandidates?: ArtistCandidate[];
  suggestion?: ArtistCandidate | null;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export type ApiErrorCode =
  | "REVIEW_EXISTS"
  | "REVIEW_HIDDEN"
  | "PROFILE_PRIVATE"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | (string & {});

// ===== User & Auth =====
export interface User {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: Role;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  displayName?: string;
}

// ===== Genre & Album =====
export interface Genre {
  id: string;
  name: string;
  albumCount?: number;
}

export interface Release {
  id: string;
  title?: string;
  country: string | null;
  date: string | null;
  format: string | null; // masih null di backend
}

export interface AlbumArtist {
  id: string;
  name: string;
}

export interface Album {
  id: string;
  title: string;
  artists: AlbumArtist[];
  releaseYear: number | null;
  coverUrl: string | null;
  // URL cadangan (TheAudioDB), dipakai hanya jika coverUrl gagal dimuat
  fallbackCoverUrl?: string | null;
  artworkSource?: string | null;
  primaryType?: string | null;
  // null = belum diklasifikasi
  secondaryTypes?: string[] | null;
  genres: string[];
  averageRating: number | null;
  reviewCount: number;
}

export interface AlbumDetail extends Album {
  releases: Release[];
}

export interface AlbumListParams {
  q?: string;
  genre?: string;
  year?: number;
  artist?: string; // MBID artis yang dipilih user
  category?: AlbumCategory;
  sort?: "relevance" | "newest" | "oldest" | "rating" | "title";
  page?: number;
  limit?: number;
}

// ===== Review =====
export type ReviewStatus = "visible" | "hidden";

export interface Review {
  id: string;
  albumId: string;
  rating: number; // kelipatan 0.5
  content: string;
  visibility: Visibility;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  user?: Pick<User, "id" | "username" | "displayName" | "avatarUrl">;
  album?: Pick<Album, "id" | "title" | "artists" | "coverUrl">;
}

export interface ReviewPayload {
  rating: number;
  content: string;
  visibility: Visibility;
}

export interface ReviewListParams {
  sort?: "newest" | "oldest" | "highest" | "lowest";
  page?: number;
  limit?: number;
}
