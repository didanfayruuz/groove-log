// ===== Umum =====
export type Role = "member" | "user" | "moderator" | "admin";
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

export interface ReleaseLabel {
  name: string;
  catalogNumber: string | null;
}

export interface Release {
  id: string;
  mbid?: string;
  title?: string;
  country: string | null;
  countryName?: string | null;
  date?: string | null;
  releaseDate?: string | null;
  barcode?: string | null;
  format: string | null;
  formatFamily?: string | null;
  status?: string | null;
  trackCount?: number | null;
  labels?: ReleaseLabel[];
}

export interface AlbumArtist {
  id: string;
  name: string;
}

export interface Album {
  id: string;
  mbid?: string | null;
  title: string;
  artists: AlbumArtist[];
  firstReleaseDate?: string | null;
  releaseYear: number | null;
  coverUrl: string | null;
  // URL cadangan (TheAudioDB), dipakai hanya jika coverUrl gagal dimuat
  fallbackCoverUrl?: string | null;
  artworkSource?: string | null;
  metadataSource?: string | null;
  primaryType?: string | null;
  // null = belum diklasifikasi
  secondaryTypes?: string[] | null;
  formats?: string[];
  genres: string[];
  averageRating: number | null;
  reviewCount: number;
}

export interface RatingBreakdownItem {
  rating: number; // 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5
  count: number;
}

export interface AlbumTracklist {
  releaseId: string;
  releaseTitle: string;
  media: {
    position: number;
    format: string | null;
    title: string | null;
    tracks: {
      position: number;
      number: string | null;
      title: string;
      lengthMs: number | null;
    }[];
  }[];
}

export interface AlbumDetail extends Album {
  description?: string | null;
  format?: string | null;
  label?: ReleaseLabel | null;
  ratingBreakdown: RatingBreakdownItem[];
  releases: Release[];
  tracklist?: AlbumTracklist | null;
  enrichment?: {
    status: string;
    syncedAt: string | null;
  };
}

export interface AlbumListParams {
  q?: string;
  genre?: string;
  year?: number;
  artist?: string; // MBID artis yang dipilih user
  category?: AlbumCategory;
  format?: string;
  sort?: "relevance" | "newest" | "oldest" | "rating" | "title";
  page?: number;
  limit?: number;
}

// ===== Review =====
export type ReviewStatus = "published" | "visible" | "hidden";

export interface Review {
  id: string;
  albumId?: string;
  rating: number; // kelipatan 0.5
  body: string | null;
  visibility?: Visibility;
  moderationStatus?: "published" | "hidden";
  status?: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  author?: Pick<User, "id" | "username" | "displayName" | "avatarUrl">;
  user?: Pick<User, "id" | "username" | "displayName" | "avatarUrl">;
  album?: Pick<Album, "id" | "title" | "artists" | "coverUrl"> | null;
}

export interface OwnReview {
  id: string;
  albumId: string;
  rating: number;
  body: string | null;
  visibility: Visibility;
  moderationStatus: "published" | "hidden";
  createdAt: string;
  updatedAt: string;
}

export interface ReviewPayload {
  rating: number;
  body?: string | null;
  visibility?: Visibility;
}

export interface ReviewListParams {
  sort?: "newest" | "highest" | "lowest";
  page?: number;
  limit?: number;
}

// ===== Admin =====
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

// ===== Home / Landing =====
export interface HomeParams {
  albumLimit?: number;
  reviewLimit?: number;
}

export interface HomeReviewAuthor {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

export interface HomeReviewAlbum {
  id: string;
  title: string;
  coverUrl: string | null;
  fallbackCoverUrl: string | null;
  releaseYear: number | null;
  artists: AlbumArtist[];
}

export interface HomeReviewItem {
  id: string;
  rating: number;
  body: string | null;
  createdAt: string;
  updatedAt: string;
  author: HomeReviewAuthor;
  album: HomeReviewAlbum | null;
}

export interface HomeData {
  todaysHits: Album[];
  featured: Album[];
  topRatedThisMonth: Album[];
  recentReviews: HomeReviewItem[];
}

export interface HomeMeta {
  generatedAt: string;
  windows: {
    hitsDays: number;
    topRatedDays: number;
  };
  fallbacks: {
    todaysHits: boolean;
    featured: boolean;
    topRatedThisMonth: boolean;
  };
}

export interface HomeResponse {
  data: HomeData;
  meta: HomeMeta;
}