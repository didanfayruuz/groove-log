// ===== Umum =====
export type Role = "user" | "moderator" | "admin";
export type Visibility = "public" | "private";

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: Pagination;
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
  slug?: string;
}

export interface Release {
  id: string;
  title?: string;
  country: string | null;
  date: string | null;
  format: string | null; // masih null di backend
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  year: number | null;
  coverUrl: string | null;
  genres: Genre[];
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
  sort?: "newest" | "oldest" | "rating" | "title";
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
  album?: Pick<Album, "id" | "title" | "artist" | "coverUrl">;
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