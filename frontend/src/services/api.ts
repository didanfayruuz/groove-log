import type {
  Album,
  AlbumDetail,
  AlbumListParams,
  ApiErrorCode,
  CommunityFeedResponse,
  CommunityFeedTab,
  CommunityFeedTypeFilter,
  FollowMutationResult,
  FollowUserItem,
  Genre,
  HomeParams,
  HomeResponse,
  LoginPayload,
  OwnReview,
  Paginated,
  RegisterPayload,
  ReportReasonCategory,
  ReportStatus,
  Review,
  ReviewComment,
  ReviewLikeResult,
  ReviewListParams,
  ReviewPayload,
  TopCuratorItem,
  UpdateProfilePayload,
  User,
  UserProfile,
  UserSearchItem,
  UserCollectionItem,
  AddCollectionPayload, 
  AlbumLibraryStatus, 
  CollectionItem, 
  CollectionListParams, 
  CollectionListResponse, 
  UpdateCollectionPayload, 
  WishlistItem, 
  WishlistListParams
} from "../types/api";

const BASE_URL = import.meta.env.VITE_API_URL;

// ===== Error class =====
export class ApiError extends Error {
  status: number;
  code: ApiErrorCode;
  details?: unknown;

  constructor(status: number, code: ApiErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// ===== Helper =====
function buildQuery(params?: object): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      sp.append(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    credentials: "include", // wajib: kirim cookie sesi
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (res.status === 204) return undefined as T;

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    // Sesuaikan dengan format error asli dari backend Didan
    const err = body?.error ?? body ?? {};
    throw new ApiError(
      res.status,
      err.code ?? "UNKNOWN_ERROR",
      err.message ?? "Terjadi kesalahan",
      err.details
    );
  }

  return body as T;
}

const get = <T>(path: string) => request<T>(path);
const post = <T>(path: string, data?: unknown) =>
  request<T>(path, { method: "POST", body: data ? JSON.stringify(data) : undefined });
const patch = <T>(path: string, data: unknown) =>
  request<T>(path, { method: "PATCH", body: JSON.stringify(data) });
const del = <T>(path: string) => request<T>(path, { method: "DELETE" });

// ===== Endpoint per modul =====
export const authApi = {
  me: async () => (await get<{ data: { user: User } }>("/auth/me")).data.user,
  login: async (p: LoginPayload) =>
    (await post<{ data: { user: User } }>("/auth/login", p)).data.user,
  register: async (p: RegisterPayload) =>
    (await post<{ data: { user: User } }>("/auth/register", p)).data.user,
  logout: () => post<void>("/auth/logout"),
};

export const albumsApi = {
  list: (params?: AlbumListParams) =>
    get<Paginated<Album>>(`/albums${buildQuery(params)}`),
  detail: async (id: string) =>
    (await get<{ data: AlbumDetail }>(`/albums/${id}`)).data,
};

export const genresApi = {
  list: () => get<{ data: Genre[] }>("/genres"),
};

export const reviewsApi = {
  listByAlbum: (albumId: string, params?: ReviewListParams) =>
    get<Paginated<Review>>(`/albums/${albumId}/reviews${buildQuery(params)}`),
  mine: async (albumId: string) =>
    (await get<{ data: OwnReview | null }>(`/albums/${albumId}/reviews/mine`)).data,
  create: async (albumId: string, p: ReviewPayload) =>
    (await post<{ data: OwnReview }>(`/albums/${albumId}/reviews`, p)).data,
  update: async (id: string, p: Partial<ReviewPayload>) =>
    (await patch<{ data: OwnReview }>(`/reviews/${id}`, p)).data,
  remove: (id: string) => del<{ data: { deleted: boolean } }>(`/reviews/${id}`),
  myReviews: (params?: ReviewListParams) =>
    get<Paginated<Review>>(`/me/reviews${buildQuery(params)}`),
  byUser: (username: string, params?: ReviewListParams) =>
    get<Paginated<Review>>(`/users/${username}/reviews${buildQuery(params)}`),
};

export const homeApi = {
  get: (params?: HomeParams) => get<HomeResponse>(`/home${buildQuery(params)}`),
};

export const communityApi = {
  follow: async (username: string) =>
    (await post<{ data: FollowMutationResult }>(`/users/${encodeURIComponent(username)}/follow`)).data,
  unfollow: async (username: string) =>
    (await del<{ data: FollowMutationResult }>(`/users/${encodeURIComponent(username)}/follow`)).data,
  followers: (username: string, params?: { page?: number; limit?: number }) =>
    get<Paginated<FollowUserItem>>(`/users/${encodeURIComponent(username)}/followers${buildQuery(params)}`),
  following: (username: string, params?: { page?: number; limit?: number }) =>
    get<Paginated<FollowUserItem>>(`/users/${encodeURIComponent(username)}/following${buildQuery(params)}`),

  likeReview: async (reviewId: string) =>
    (await post<{ data: ReviewLikeResult }>(`/reviews/${reviewId}/like`)).data,
  unlikeReview: async (reviewId: string) =>
    (await del<{ data: ReviewLikeResult }>(`/reviews/${reviewId}/like`)).data,

  listComments: (reviewId: string, params?: { page?: number; limit?: number }) =>
    get<Paginated<ReviewComment>>(`/reviews/${reviewId}/comments${buildQuery(params)}`),
  createComment: async (reviewId: string, body: string) =>
    (await post<{ data: ReviewComment }>(`/reviews/${reviewId}/comments`, { body })).data,
  deleteComment: (commentId: string) =>
    del<{ data: { deleted: boolean } }>(`/comments/${commentId}`),

  reportReview: (reviewId: string, payload: { reasonCategory: ReportReasonCategory; details?: string }) =>
    post<{ data: { id: string; status: ReportStatus } }>(`/reviews/${reviewId}/report`, payload),

  feed: (params?: {
    tab?: CommunityFeedTab;
    type?: CommunityFeedTypeFilter;
    limit?: number;
    cursor?: string;
  }) => get<CommunityFeedResponse>(`/community/feed${buildQuery(params)}`),

  topCurators: async (limit = 6) =>
    (await get<{ data: TopCuratorItem[] }>(`/community/top-curators${buildQuery({ limit })}`)).data,
};

export const profileApi = {
  searchUsers: async (q: string, limit = 8) =>
    (
      await get<{ data: UserSearchItem[] }>(
        `/users/search${buildQuery({ q, limit })}`
      )
    ).data,
  getByUsername: async (username: string) =>
    (await get<{ data: UserProfile }>(`/users/${encodeURIComponent(username)}`)).data,
  updateMe: async (payload: UpdateProfilePayload) =>
    (await patch<{ data: UserProfile }>("/me/profile", payload)).data,
  getUserCollection: (username: string, params?: { page?: number; limit?: number }) =>
    get<Paginated<UserCollectionItem>>(
      `/users/${encodeURIComponent(username)}/collection${buildQuery(params)}`
    ),
  getMyWishlist: (params?: { page?: number; limit?: number }) =>
    get<Paginated<WishlistItem>>(`/me/wishlist${buildQuery(params)}`),
};

export const libraryApi = {
  listCollection: (params?: CollectionListParams) =>
    get<CollectionListResponse>(`/me/collection${buildQuery(params)}`),
  addCollection: async (payload: AddCollectionPayload) =>
    (await post<{ data: CollectionItem }>("/me/collection", payload)).data,
  updateCollection: async (id: string, payload: UpdateCollectionPayload) =>
    (await patch<{ data: CollectionItem }>(`/me/collection/${id}`, payload)).data,
  removeCollection: (id: string) =>
    del<{ data: { deleted: boolean } }>(`/me/collection/${id}`),

  listWishlist: (params?: WishlistListParams) =>
    get<Paginated<WishlistItem>>(`/me/wishlist${buildQuery(params)}`),
  addWishlist: async (albumId: string) =>
    (await post<{ data: WishlistItem }>("/me/wishlist", { albumId })).data,
  removeWishlist: (id: string) =>
    del<{ data: { deleted: boolean } }>(`/me/wishlist/${id}`),

  albumStatus: async (albumId: string) =>
    (await get<{ data: AlbumLibraryStatus }>(`/albums/${albumId}/my-library`)).data,
};