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

export interface AdminPermissions {
  canViewStats: boolean;
  canViewEmails: boolean;
  canBanUsers: boolean;
  canChangeRoles: boolean;
  canHideReviews: boolean;
  canManageCatalog: boolean;
  canViewLogs: boolean;
}

export interface AdminStats {
  users: {
    total: number;
    active: number;
    suspended: number;
    banned: number;
    newLast7Days: number;
    newLast30Days: number;
  };
  reviews: { total: number; published: number; hidden: number };
  catalog: { albums: number; collections: number; wishlists: number };
  moderation: { actionsLast7Days: number };
}

export type ModerationAction =
  | "user.status_change"
  | "user.role_change"
  | "review.hide"
  | "review.restore"
  | "catalog.create"
  | "catalog.update";

export interface ModerationLogItem {
  id: string;
  action: ModerationAction;
  targetType: "user" | "review" | "album";
  targetId: string;
  reason: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string; username: string; role: "member" | "moderator" | "admin" };
  target: Record<string, unknown> | null;
}