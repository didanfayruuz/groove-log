// ===== Umum =====
export type Role = "member" | "admin";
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
  | "COLLECTION_PRIVATE"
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
  status?: "active" | "suspended" | "banned";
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
  likeCount?: number;
  commentCount?: number;
  likedByMe?: boolean;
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
  rating?: number;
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
  canManageReports?: boolean;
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
  moderation: { actionsLast7Days: number; openReports?: number };
  reports?: { total: number; open: number; resolved: number; dismissed: number };
  openReports?: number;
}

export type ModerationAction =
  | "user.status_change"
  | "user.role_change"
  | "review.hide"
  | "review.restore"
  | "catalog.create"
  | "catalog.update"
  | "catalog.delete"
  | "report.resolve"
  | "report.dismiss"
  | "comment.hide";

export interface ModerationLogItem {
  id: string;
  action: ModerationAction;
  targetType: "user" | "review" | "album" | "report" | "comment";
  targetId: string;
  reason: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string; username: string; role: "member" | "admin" };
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
  likeCount?: number;
  commentCount?: number;
  likedByMe?: boolean;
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

// ===== Community (P1) =====
export interface FollowMutationResult {
  userId: string;
  username: string;
  following: boolean;
  followerCount: number;
}

export interface FollowUserItem {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  followedAt: string;
  isFollowing: boolean;
}

export interface ReviewLikeResult {
  reviewId: string;
  liked: boolean;
  likeCount: number;
}

export interface ReviewComment {
  id: string;
  reviewId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
}

export type ReportReasonCategory =
  | "spam"
  | "harassment"
  | "hate_speech"
  | "spoiler"
  | "inappropriate"
  | "other";

export type ReportStatus = "open" | "resolved" | "dismissed";

export type CommunityFeedTab = "for_you" | "following";
export type CommunityFeedTypeFilter = "all" | "review" | "collection";

export interface FeedActor {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

export type CommunityFeedItem =
  | {
      id: string; // "review:<uuid>"
      type: "review";
      activityAt: string;
      actor: FeedActor;
      album: Album | null;
      review: {
        id: string;
        rating: number;
        body: string | null;
        createdAt: string;
        updatedAt: string;
        likeCount: number;
        commentCount: number;
        likedByMe: boolean;
      };
    }
  | {
      id: string; // "collection:<uuid>"
      type: "collection_log";
      activityAt: string;
      actor: FeedActor;
      album: Album | null;
      collection: {
        id: string;
        status: "owned" | "listened";
        addedAt: string;
        release: {
          id: string;
          title: string;
          format: string | null;
          country: string | null;
        } | null;
      };
    };

export interface CommunityFeedResponse {
  data: CommunityFeedItem[];
  meta: {
    tab: CommunityFeedTab;
    type: CommunityFeedTypeFilter;
    limit: number;
    nextCursor: string | null;
    hasMore: boolean;
  };
}

export interface TopCuratorItem {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  score: number;
  isFollowing: boolean;
  stats: {
    reviewCount: number;
    collectionCount: number;
    followerCount: number;
    likesReceived: number;
  };
}

export interface AdminReportItem {
  id: string;
  status: ReportStatus;
  reasonCategory: ReportReasonCategory;
  details: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  reporter: { id: string; username: string; displayName: string | null } | null;
  resolvedBy: { id: string; username: string; role: "member" | "admin" } | null;
  openReportCountForReview: number;
  review: {
    id: string;
    rating: number;
    body: string | null;
    moderationStatus: "published" | "hidden";
    author: { id: string; username: string; status: "active" | "suspended" | "banned" };
    album: { id: string; title: string; coverUrl: string | null };
  } | null;
}

// ===== Profile & Avatar =====
export interface TopGenreItem {
  name: string;
  count: number;
  percent: number;
}

export interface UserProfileStats {
  reviews: number;
  collection: number | null;
  wishlist: number | null;
  followers: number | null;
  following: number | null;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  joinedAt: string;
  bio: string | null;
  location: string | null;
  isOwner: boolean;
  access: "full" | "restricted";
  profileVisibility: Visibility | null;
  collectionVisibility: Visibility | null;
  status?: "active" | "suspended" | "banned";
  followerCount: number | null;
  followingCount: number | null;
  isFollowing: boolean;
  stats: UserProfileStats | null;
  topGenres: TopGenreItem[] | null;
}

export interface UpdateProfilePayload {
  displayName?: string;
  username?: string;
  bio?: string | null;
  location?: string | null;
  avatarUrl?: string | null;
  profileVisibility?: Visibility;
  collectionVisibility?: Visibility;
}

export interface UserSearchItem {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  reviewCount: number;
  followerCount: number;
}

export interface UserCollectionItem {
  id: string;
  status: "owned" | "listened";
  addedAt: string;
  album: Album;
  release: {
    id: string;
    title: string;
    format: string | null;
    country: string | null;
  } | null;
}

// ===== My Library (Collection & Wishlist) =====
export type CollectionStatus = "owned" | "listened";

export interface CollectionCounts {
  all: number;
  owned: number;
  listened: number;
}

export interface CollectionRelease {
  id: string;
  title: string;
  format: string | null;
  country: string | null;
  year?: number | null;
  date?: string | null;
}

export interface CollectionItem {
  id: string;
  albumId?: string;
  releaseId?: string | null;
  status: CollectionStatus;
  note: string | null;
  myRating?: number | null;
  addedAt: string;
  updatedAt?: string;
  album: Album;
  release: CollectionRelease | null;
}

export interface CollectionListResponse {
  data: CollectionItem[];
  meta: PaginationMeta & {
    counts?: CollectionCounts;
  };
}

export interface CollectionListParams {
  status?: CollectionStatus;
  q?: string;
  sort?: "recent" | "title";
  page?: number;
  limit?: number;
}

export interface AddCollectionPayload {
  albumId: string;
  status: CollectionStatus;
  releaseId?: string | null;
  note?: string | null;
}

export interface UpdateCollectionPayload {
  status?: CollectionStatus;
  releaseId?: string | null;
  note?: string | null;
}

export interface WishlistItem {
  id: string;
  addedAt: string;
  album: Album;
}

export interface WishlistListParams {
  q?: string;
  sort?: "recent" | "title";
  page?: number;
  limit?: number;
}

export interface AlbumLibraryStatus {
  inCollection: boolean;
  collectionItem: CollectionItem | null;
  inWishlist: boolean;
  wishlistItemId: string | null;
}