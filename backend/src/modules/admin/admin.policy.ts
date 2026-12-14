import type {
  ModerationAction,
  UserRole,
  UserStatus,
} from "./admin.constants";

export type PolicyDecision =
  | { ok: true }
  | { ok: false; status: number; code: string; message: string };

export type ActorInfo = { id: string; role: UserRole };
export type TargetUserInfo = { id: string; role: UserRole; status: UserStatus };

// 1. Izin ubah status user
export function canChangeUserStatus(args: {
  actor: ActorInfo;
  target: TargetUserInfo;
  newStatus: UserStatus;
}): PolicyDecision {
  const { actor, target, newStatus } = args;

  if (actor.role !== "admin") {
    return {
      ok: false,
      status: 403,
      code: "ADMIN_ONLY_ACTION",
      message: "Hanya admin yang boleh mengubah status pengguna",
    };
  }
  if (actor.id === target.id) {
    return {
      ok: false,
      status: 403,
      code: "CANNOT_MODIFY_SELF",
      message: "Tidak bisa mengubah status akun sendiri",
    };
  }
  if (target.status === newStatus) {
    return {
      ok: false,
      status: 409,
      code: "STATUS_UNCHANGED",
      message: `Status user sudah '${newStatus}'`,
    };
  }

  return { ok: true };
}

// 2. Izin ubah role user
export function canChangeUserRole(args: {
  actor: ActorInfo;
  target: TargetUserInfo;
  newRole: UserRole;
}): PolicyDecision {
  const { actor, target, newRole } = args;

  if (actor.role !== "admin") {
    return {
      ok: false,
      status: 403,
      code: "ADMIN_ONLY_ACTION",
      message: "Hanya admin yang boleh mengubah role pengguna",
    };
  }
  if (actor.id === target.id) {
    return {
      ok: false,
      status: 403,
      code: "CANNOT_MODIFY_SELF",
      message: "Tidak bisa mengubah role akun sendiri",
    };
  }
  if (target.role === newRole) {
    return {
      ok: false,
      status: 409,
      code: "ROLE_UNCHANGED",
      message: `Role user sudah '${newRole}'`,
    };
  }
  if (newRole === "admin" && target.status !== "active") {
    return {
      ok: false,
      status: 409,
      code: "TARGET_NOT_ACTIVE",
      message: "Akun yang tidak aktif tidak bisa dipromosikan menjadi admin",
    };
  }

  return { ok: true };
}

// 3. Izin tulis katalog (POST / PATCH / DELETE)
export function canManageCatalog(args: { actor: ActorInfo }): PolicyDecision {
  if (args.actor.role !== "admin") {
    return {
      ok: false,
      status: 403,
      code: "ADMIN_ONLY_ACTION",
      message: "Hanya admin yang boleh menambah, mengubah, atau menghapus data katalog",
    };
  }
  return { ok: true };
}

// 4. Perlindungan admin aktif terakhir
export function wouldRemoveLastActiveAdmin(args: {
  target: TargetUserInfo;
  newStatus?: UserStatus;
  newRole?: UserRole;
  activeAdminIds: string[];
}): boolean {
  const { target, newStatus, newRole, activeAdminIds } = args;
  const isCurrentlyActiveAdmin =
    target.role === "admin" &&
    target.status === "active" &&
    activeAdminIds.includes(target.id);

  if (!isCurrentlyActiveAdmin) return false;

  const losesActive = newStatus !== undefined && newStatus !== "active";
  const losesAdmin = newRole !== undefined && newRole !== "admin";
  if (!losesActive && !losesAdmin) return false;

  const remaining = activeAdminIds.filter((id) => id !== target.id);
  return remaining.length === 0;
}

// 5. Penyembunyian email untuk non-admin
export function shapeUserForActor<T extends { email: string | null }>(
  user: T,
  actor: ActorInfo
): Omit<T, "email"> & { email: string | null } {
  return {
    ...user,
    email: actor.role === "admin" ? user.email : null,
  };
}

// 6. Matriks permissions untuk GET /api/admin/me
export function buildPermissions(role: UserRole) {
  const isAdmin = role === "admin";
  return {
    canViewStats: isAdmin,
    canViewEmails: isAdmin,
    canBanUsers: isAdmin,
    canChangeRoles: isAdmin,
    canHideReviews: isAdmin,
    canManageReports: isAdmin,
    canManageCatalog: isAdmin,
    canViewLogs: isAdmin,
  };
}

// 7. Pembentuk metadata log audit yang aman (tanpa email / isi review)
export type LogMetadataInput =
  | { action: "user.status_change"; from: UserStatus; to: UserStatus }
  | { action: "user.role_change"; from: UserRole; to: UserRole }
  | {
      action: "review.hide" | "review.restore";
      reviewId: string;
      albumId: string;
      authorId: string;
      reportId?: string;
    }
  | { action: "catalog.create"; albumId: string; title: string }
  | { action: "catalog.update"; albumId: string; title: string; changedFields: string[] }
  | { action: "catalog.delete"; albumId: string; title: string }
  | {
      action: "report.resolve";
      reportId: string;
      reviewId: string;
      resolvedCount: number;
      resolutionAction: "hide_review";
    }
  | { action: "report.dismiss"; reportId: string; reviewId: string }
  | { action: "comment.hide"; commentId: string; reviewId: string; authorId: string };

export function buildLogMetadata(input: LogMetadataInput): Record<string, unknown> {
  switch (input.action) {
    case "user.status_change": {
      const operation =
        input.from === "banned"
          ? "unban"
          : input.to === "banned"
            ? "ban"
            : input.to === "suspended"
              ? "suspend"
              : "activate";
      return {
        from: input.from,
        to: input.to,
        fromStatus: input.from,
        toStatus: input.to,
        operation,
      };
    }
    case "user.role_change":
      return { from: input.from, to: input.to };
    case "review.hide":
    case "review.restore":
      return {
        reviewId: input.reviewId,
        albumId: input.albumId,
        authorId: input.authorId,
        ...(input.reportId ? { reportId: input.reportId } : {}),
      };
    case "catalog.create":
      return { albumId: input.albumId, title: input.title };
    case "catalog.update":
      return {
        albumId: input.albumId,
        title: input.title,
        changedFields: input.changedFields,
      };
    case "catalog.delete":
      return { albumId: input.albumId, title: input.title };
    case "report.resolve":
      return {
        reportId: input.reportId,
        reviewId: input.reviewId,
        resolvedCount: input.resolvedCount,
        action: input.resolutionAction,
      };
    case "report.dismiss":
      return {
        reportId: input.reportId,
        reviewId: input.reviewId,
      };
    case "comment.hide":
      return {
        commentId: input.commentId,
        reviewId: input.reviewId,
        authorId: input.authorId,
      };
  }
}

// 8. Diff perubahan katalog (urutan artistIds berpengaruh, urutan genreIds tidak berpengaruh)
export type AlbumComparableSnapshot = {
  mbid: string | null;
  title: string;
  primaryType: string | null;
  firstReleaseDate: string | null;
  releaseYear: number | null;
  coverUrl: string | null;
  description: string | null;
  artistIds: string[];
  genreIds: string[];
};

export function computeChangedFields(
  before: AlbumComparableSnapshot,
  after: AlbumComparableSnapshot
): string[] {
  const changed: string[] = [];
  const scalarKeys = [
    "mbid",
    "title",
    "primaryType",
    "firstReleaseDate",
    "releaseYear",
    "coverUrl",
    "description",
  ] as const;

  for (const key of scalarKeys) {
    if (before[key] !== after[key]) changed.push(key);
  }

  // Urutan artistIds penting karena kolom `position`
  const sameArtists =
    before.artistIds.length === after.artistIds.length &&
    before.artistIds.every((id, idx) => id === after.artistIds[idx]);
  if (!sameArtists) changed.push("artistIds");

  // Urutan genreIds TIDAK penting (himpunan)
  const bGenres = [...new Set(before.genreIds)].sort();
  const aGenres = [...new Set(after.genreIds)].sort();
  const sameGenres =
    bGenres.length === aGenres.length && bGenres.every((id, idx) => id === aGenres[idx]);
  if (!sameGenres) changed.push("genreIds");

  return changed;
}

// 9. Turunkan releaseYear dari firstReleaseDate bila explicitYear tidak diberikan
export function deriveReleaseYear(
  firstReleaseDate: string | null | undefined,
  explicitYear: number | null | undefined
): number | null {
  if (typeof explicitYear === "number" && Number.isInteger(explicitYear)) {
    return explicitYear;
  }
  if (!firstReleaseDate) return null;
  const trimmed = firstReleaseDate.trim();
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(trimmed)) return null;
  const year = Number(trimmed.slice(0, 4));
  return year >= 1900 && year <= 2100 ? year : null;
}

// 10. Validasi rentang tanggal filter log audit (maks 366 hari)
const MAX_RANGE_MS = 366 * 24 * 60 * 60 * 1000;

export type DateRangeResult =
  | { ok: true; fromDate: Date | null; toDate: Date | null }
  | { ok: false; message: string };

export function parseLogDateRange(
  from?: string | null,
  to?: string | null
): DateRangeResult {
  let fromDate: Date | null = null;
  let toDate: Date | null = null;

  if (from) {
    const d = new Date(from);
    if (Number.isNaN(d.getTime())) return { ok: false, message: "Format tanggal 'from' tidak valid" };
    fromDate = d;
  }
  if (to) {
    const d = new Date(to);
    if (Number.isNaN(d.getTime())) return { ok: false, message: "Format tanggal 'to' tidak valid" };
    toDate = d;
  }
  if (fromDate && toDate) {
    if (fromDate.getTime() > toDate.getTime()) {
      return { ok: false, message: "Tanggal 'from' tidak boleh lebih besar dari 'to'" };
    }
    if (toDate.getTime() - fromDate.getTime() > MAX_RANGE_MS) {
      return { ok: false, message: "Rentang tanggal log maksimal 366 hari" };
    }
  }
  return { ok: true, fromDate, toDate };
}

export type { ModerationAction };