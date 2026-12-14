import { ApiError } from "@/services/api";
import type {
  AdminPermissions,
  AdminReportItem,
  AdminStats,
  ModerationAction,
  ModerationLogItem,
  Paginated,
  ReportReasonCategory,
  ReportStatus,
  Role,
} from "@/types/api";

const BASE_URL = import.meta.env.VITE_API_URL;

export type AdminUserStatus = "active" | "suspended" | "banned";
export type AdminUserRole = "member" | "admin";
export type AdminReviewStatus = "published" | "hidden";
export type AdminTargetType = "user" | "review" | "album" | "report" | "comment";

export interface AdminMeResponse {
  user: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
    role: Role;
  };
  permissions: AdminPermissions;
}

export interface AdminUserItem {
  id: string;
  username: string;
  displayName: string | null;
  email: string | null;
  avatarUrl: string | null;
  role: AdminUserRole;
  status: AdminUserStatus;
  createdAt: string;
  reviewCount: number;
  hiddenReviewCount: number;
}

export interface AdminUserDetail extends AdminUserItem {
  bio: string | null;
  location: string | null;
  updatedAt: string;
  stats: {
    reviews: number;
    hiddenReviews: number;
    collection: number;
    wishlist: number;
  };
  recentModerationLogs: {
    id: string;
    action: ModerationAction;
    reason: string;
    metadata: Record<string, unknown> | null;
    createdAt: string;
    actor: { id: string; username: string; role: AdminUserRole };
  }[];
}

export interface AdminUsersParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: AdminUserStatus;
  role?: AdminUserRole;
  sort?: "newest" | "oldest" | "username";
}

export interface AdminReviewItem {
  id: string;
  rating: number;
  body: string | null;
  visibility: "public" | "private";
  moderationStatus: AdminReviewStatus;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    username: string;
    displayName: string | null;
    status: AdminUserStatus;
  };
  album: {
    id: string;
    title: string;
    coverUrl: string | null;
    artists: { id: string; name: string }[];
  };
  lastModeration: {
    action: string;
    reason: string;
    createdAt: string;
    actor: { id: string; username: string };
  } | null;
}

export interface AdminReviewDetail extends AdminReviewItem {
  author: AdminReviewItem["author"] & { avatarUrl: string | null };
  album: AdminReviewItem["album"] & { releaseYear: number | null };
  moderationHistory: {
    id: string;
    action: ModerationAction;
    reason: string;
    metadata: Record<string, unknown> | null;
    createdAt: string;
    actor: { id: string; username: string; role: AdminUserRole };
  }[];
}

export interface AdminReviewsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: AdminReviewStatus;
  userId?: string;
  albumId?: string;
  sort?: "newest" | "oldest" | "highest" | "lowest";
}

export interface AdminReportsParams {
  page?: number;
  limit?: number;
  status?: ReportStatus | "all";
  reasonCategory?: ReportReasonCategory;
  reviewId?: string;
}

export interface AdminArtistOption {
  id: string;
  mbid: string | null;
  name: string;
}

export interface AdminGenreOption {
  id: string;
  name: string;
}

export interface AdminAlbumItem {
  id: string;
  mbid: string | null;
  title: string;
  primaryType: string | null;
  secondaryTypes: string[] | null;
  firstReleaseDate: string | null;
  releaseYear: number | null;
  coverUrl: string | null;
  metadataSource: string | null;
  createdAt: string;
  updatedAt: string;
  artists: AdminArtistOption[];
  genres: AdminGenreOption[];
  averageRating: number | null;
  reviewCount: number;
  collectionCount: number;
}

export interface AdminAlbumRelease {
  id: string;
  mbid: string | null;
  title: string;
  releaseDate: string | null;
  country: string | null;
  barcode: string | null;
  format: string | null;
  status: string | null;
}

export interface AdminAlbumDetail extends AdminAlbumItem {
  description: string | null;
  formats: string[] | null;
  releases: AdminAlbumRelease[];
  recentModerationLogs: {
    id: string;
    action: ModerationAction;
    reason: string;
    metadata: Record<string, unknown> | null;
    createdAt: string;
    actor: { id: string; username: string; role: AdminUserRole };
  }[];
}

export interface AdminAlbumsParams {
  page?: number;
  limit?: number;
  q?: string;
  genre?: string;
  year?: number;
  primaryType?: string;
  sort?: "newest" | "oldest" | "title" | "created";
}

export interface CreateAdminAlbumPayload {
  title: string;
  mbid?: string | null;
  primaryType?: string | null;
  firstReleaseDate?: string | null;
  releaseYear?: number | null;
  coverUrl?: string | null;
  description?: string | null;
  artistIds: string[];
  newArtists: string[];
  genreIds: string[];
  newGenres: string[];
  reason?: string;
}

export interface UpdateAdminAlbumPayload {
  title?: string;
  mbid?: string | null;
  primaryType?: string | null;
  firstReleaseDate?: string | null;
  releaseYear?: number | null;
  coverUrl?: string | null;
  description?: string | null;
  artistIds?: string[];
  newArtists?: string[];
  genreIds?: string[];
  newGenres?: string[];
  reason: string;
}

export interface DeleteAdminAlbumPayload {
  reason: string;
}

export interface AdminLogsParams {
  page?: number;
  limit?: number;
  actorId?: string;
  targetType?: AdminTargetType;
  targetId?: string;
  action?: ModerationAction;
  from?: string;
  to?: string;
}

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

async function adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (res.status === 204) return undefined as T;

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = body?.error ?? body ?? {};
    throw new ApiError(
      res.status,
      err.code ?? "UNKNOWN_ERROR",
      err.message ?? "Terjadi kesalahan pada server",
      err.details
    );
  }

  return body as T;
}

export function extractApiErrorMessage(err: unknown, fallback = "Terjadi kesalahan"): string {
  if (err instanceof ApiError) {
    if (Array.isArray(err.details) && err.details.length > 0) {
      const first = err.details[0] as { message?: unknown } | undefined;
      if (typeof first?.message === "string" && first.message.trim()) {
        return first.message;
      }
    }
    return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const adminApi = {
  me: async () => (await adminRequest<{ data: AdminMeResponse }>("/admin/me")).data,

  stats: async () => (await adminRequest<{ data: AdminStats }>("/admin/stats")).data,

  listUsers: (params?: AdminUsersParams) =>
    adminRequest<Paginated<AdminUserItem>>(`/admin/users${buildQuery(params)}`),

  getUser: async (id: string) =>
    (await adminRequest<{ data: AdminUserDetail }>(`/admin/users/${id}`)).data,

  changeUserStatus: async (
    id: string,
    payload: { status: AdminUserStatus; reason: string }
  ) =>
    (
      await adminRequest<{ data: AdminUserDetail }>(`/admin/users/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      })
    ).data,

  changeUserRole: async (
    id: string,
    payload: { role: AdminUserRole; reason: string }
  ) =>
    (
      await adminRequest<{ data: AdminUserDetail }>(`/admin/users/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      })
    ).data,

  listReviews: (params?: AdminReviewsParams) =>
    adminRequest<Paginated<AdminReviewItem>>(`/admin/reviews${buildQuery(params)}`),

  getReview: async (id: string) =>
    (await adminRequest<{ data: AdminReviewDetail }>(`/admin/reviews/${id}`)).data,

  hideReview: async (id: string, reason: string) =>
    (
      await adminRequest<{ data: AdminReviewDetail }>(`/admin/reviews/${id}/hide`, {
        method: "PATCH",
        body: JSON.stringify({ reason }),
      })
    ).data,

  restoreReview: async (id: string, reason: string) =>
    (
      await adminRequest<{ data: AdminReviewDetail }>(`/admin/reviews/${id}/restore`, {
        method: "PATCH",
        body: JSON.stringify({ reason }),
      })
    ).data,

  listReports: (params?: AdminReportsParams) =>
    adminRequest<Paginated<AdminReportItem>>(`/admin/reports${buildQuery(params)}`),

  resolveReport: async (
    id: string,
    payload: { action: "hide_review" | "dismiss"; note: string }
  ) =>
    (
      await adminRequest<{ data: AdminReportItem }>(`/admin/reports/${id}/resolve`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      })
    ).data,

  listArtists: async (q?: string, limit = 30) =>
    (
      await adminRequest<{ data: AdminArtistOption[] }>(
        `/admin/artists${buildQuery({ q, limit })}`
      )
    ).data,

  listGenres: async (q?: string, limit = 30) =>
    (
      await adminRequest<{ data: AdminGenreOption[] }>(
        `/admin/genres${buildQuery({ q, limit })}`
      )
    ).data,

  listAlbums: (params?: AdminAlbumsParams) =>
    adminRequest<Paginated<AdminAlbumItem>>(`/admin/albums${buildQuery(params)}`),

  getAlbum: async (id: string) =>
    (await adminRequest<{ data: AdminAlbumDetail }>(`/admin/albums/${id}`)).data,

  createAlbum: async (payload: CreateAdminAlbumPayload) =>
    (
      await adminRequest<{ data: AdminAlbumDetail }>("/admin/albums", {
        method: "POST",
        body: JSON.stringify(payload),
      })
    ).data,

  updateAlbum: async (id: string, payload: UpdateAdminAlbumPayload) =>
    (
      await adminRequest<{ data: AdminAlbumDetail }>(`/admin/albums/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      })
    ).data,

  deleteAlbum: async (id: string, payload: DeleteAdminAlbumPayload) =>
    (
      await adminRequest<{ data: { id: string; title: string } }>(`/admin/albums/${id}`, {
        method: "DELETE",
        body: JSON.stringify(payload),
      })
    ).data,

  listLogs: (params?: AdminLogsParams) =>
    adminRequest<Paginated<ModerationLogItem>>(`/admin/logs${buildQuery(params)}`),
};