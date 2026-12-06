import type {
  Album,
  AlbumDetail,
  AlbumListParams,
  ApiErrorCode,
  Genre,
  HomeParams,
  HomeResponse,
  LoginPayload,
  Paginated,
  RegisterPayload,
  Review,
  ReviewListParams,
  ReviewPayload,
  User,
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
  detail: (id: string) => get<AlbumDetail>(`/albums/${id}`),
};

export const genresApi = {
  list: () => get<{ data: Genre[] }>("/genres"),
};

export const reviewsApi = {
  listByAlbum: (albumId: string, params?: ReviewListParams) =>
    get<Paginated<Review>>(`/albums/${albumId}/reviews${buildQuery(params)}`),
  mine: (albumId: string) => get<Review>(`/albums/${albumId}/reviews/mine`),
  create: (albumId: string, p: ReviewPayload) =>
    post<Review>(`/albums/${albumId}/reviews`, p),
  update: (id: string, p: Partial<ReviewPayload>) =>
    patch<Review>(`/reviews/${id}`, p),
  remove: (id: string) => del<void>(`/reviews/${id}`),
  myReviews: (params?: ReviewListParams) =>
    get<Paginated<Review>>(`/me/reviews${buildQuery(params)}`),
  byUser: (username: string, params?: ReviewListParams) =>
    get<Paginated<Review>>(`/users/${username}/reviews${buildQuery(params)}`),
};

export const homeApi = {
  get: (params?: HomeParams) => get<HomeResponse>(`/home${buildQuery(params)}`),
};