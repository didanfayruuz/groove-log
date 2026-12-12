import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  albumsApi,
  ApiError,
  communityApi,
  libraryApi,
  reviewsApi,
} from "@/services/api";
import type {
  AddCollectionPayload,
  AlbumLibraryStatus,
  CollectionItem,
  Paginated,
  ReportReasonCategory,
  Review,
  ReviewListParams,
  UpdateCollectionPayload,
} from "@/types/api";

function toCollectionItem(entry: unknown): CollectionItem | null {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    return null;
  }
  const raw = entry as Record<string, unknown>;
  if (typeof raw.id !== "string" || !raw.id) {
    return null;
  }

  const releaseObj =
    raw.release && typeof raw.release === "object"
      ? (raw.release as CollectionItem["release"])
      : null;
  const releaseId =
    typeof raw.releaseId === "string" && raw.releaseId
      ? raw.releaseId
      : releaseObj?.id ?? null;

  return {
    ...(raw as unknown as CollectionItem),
    id: raw.id,
    status: raw.status === "listened" ? "listened" : "owned",
    note: typeof raw.note === "string" ? raw.note : null,
    releaseId,
    release:
      releaseObj ??
      (releaseId
        ? { id: releaseId, title: "", format: null, country: null }
        : null),
  };
}

function normalizeLibraryStatus(raw: unknown): AlbumLibraryStatus {
  const obj = (raw ?? {}) as Record<string, unknown>;

  let collectionItem: CollectionItem | null = null;
  if (Array.isArray(obj.collection)) {
    collectionItem =
      obj.collection.length > 0 ? toCollectionItem(obj.collection[0]) : null;
  } else {
    collectionItem =
      toCollectionItem(obj.collectionItem) ?? toCollectionItem(obj.collection);
  }

  const wishlistObj =
    (obj.wishlistItem as { id?: string } | null | undefined) ??
    (obj.wishlist as { id?: string } | null | undefined) ??
    null;

  const wishlistItemId =
    (typeof obj.wishlistItemId === "string" && obj.wishlistItemId) ||
    (typeof wishlistObj?.id === "string" && wishlistObj.id) ||
    null;

  const inCollection =
    typeof obj.inCollection === "boolean"
      ? obj.inCollection && Boolean(collectionItem)
      : Boolean(collectionItem);

  const inWishlist =
    typeof obj.inWishlist === "boolean"
      ? obj.inWishlist
      : Boolean(wishlistItemId);

  return {
    inCollection,
    collectionItem,
    inWishlist,
    wishlistItemId,
  };
}

export function useAlbumDetail(albumId: string) {
  return useQuery({
    queryKey: ["album", albumId],
    queryFn: () => albumsApi.detail(albumId),
    enabled: Boolean(albumId),
  });
}

export function useAlbumReviews(albumId: string, params: ReviewListParams) {
  return useQuery({
    queryKey: [
      "album-reviews",
      albumId,
      params.sort,
      params.rating ?? "all",
      params.page,
      params.limit,
    ],
    queryFn: () => reviewsApi.listByAlbum(albumId, params),
    enabled: Boolean(albumId),
  });
}

export function useMyLibraryStatus(albumId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["my-library", albumId],
    queryFn: async (): Promise<AlbumLibraryStatus> => {
      try {
        const res = await libraryApi.albumStatus(albumId);
        return normalizeLibraryStatus(res);
      } catch (err) {
        // Fallback aman jika endpoint status belum tersedia (404)
        if (err instanceof ApiError && err.status === 404) {
          const [colRes, wishRes] = await Promise.all([
            libraryApi.listCollection({ limit: 100 }).catch(() => null),
            libraryApi.listWishlist({ limit: 100 }).catch(() => null),
          ]);
          const foundCol =
            colRes?.data.find((c) => c.album.id === albumId) ?? null;
          const foundWish =
            wishRes?.data.find((w) => w.album.id === albumId) ?? null;
          return {
            inCollection: Boolean(foundCol),
            collectionItem: foundCol,
            inWishlist: Boolean(foundWish),
            wishlistItemId: foundWish?.id ?? null,
          };
        }
        throw err;
      }
    },
    enabled: Boolean(albumId) && enabled,
  });
}

export function useMyReview(albumId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["my-review", albumId],
    queryFn: () => reviewsApi.mine(albumId),
    enabled: Boolean(albumId) && enabled,
  });
}

export function useToggleWishlist(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      status: AlbumLibraryStatus | undefined
    ): Promise<{ added: boolean; wishlistItemId: string | null }> => {
      if (status?.inWishlist) {
        let targetId = status.wishlistItemId;
        // Jika wishlistItemId belum sempat terisi, cari berdasarkan albumId
        if (!targetId) {
          const list = await libraryApi.listWishlist({ limit: 100 });
          targetId =
            list.data.find((w) => w.album.id === albumId)?.id ?? null;
        }
        if (targetId) {
          await libraryApi.removeWishlist(targetId);
          return { added: false, wishlistItemId: null };
        }
      }

      const created = await libraryApi.addWishlist(albumId);
      return { added: true, wishlistItemId: created?.id ?? null };
    },
    onMutate: async (status) => {
      await queryClient.cancelQueries({ queryKey: ["my-library", albumId] });
      const prev = queryClient.getQueryData<AlbumLibraryStatus>([
        "my-library",
        albumId,
      ]);
      const currentlyInWishlist = Boolean(
        prev?.inWishlist ?? status?.inWishlist
      );

      queryClient.setQueryData<AlbumLibraryStatus>(["my-library", albumId], {
        inCollection: prev?.inCollection ?? status?.inCollection ?? false,
        collectionItem: prev?.collectionItem ?? status?.collectionItem ?? null,
        inWishlist: !currentlyInWishlist,
        wishlistItemId: currentlyInWishlist
          ? null
          : prev?.wishlistItemId ?? status?.wishlistItemId ?? null,
      });

      return { prev };
    },
    onSuccess: (result) => {
      queryClient.setQueryData<AlbumLibraryStatus>(
        ["my-library", albumId],
        (old) => ({
          inCollection: old?.inCollection ?? false,
          collectionItem: old?.collectionItem ?? null,
          inWishlist: result.added,
          wishlistItemId: result.wishlistItemId,
        })
      );
      toast.success(
        result.added ? "Added to wishlist." : "Removed from wishlist."
      );
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(["my-library", albumId], ctx.prev);
      } else {
        queryClient.removeQueries({ queryKey: ["my-library", albumId] });
      }
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update wishlist."
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-library", albumId] });
      void queryClient.invalidateQueries({ queryKey: ["my-wishlist"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useSaveCollection(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (vars: {
      collectionId?: string;
      addPayload?: AddCollectionPayload;
      updatePayload?: UpdateCollectionPayload;
    }) => {
      if (vars.collectionId && vars.updatePayload) {
        return libraryApi.updateCollection(
          vars.collectionId,
          vars.updatePayload
        );
      }
      if (vars.addPayload) {
        return libraryApi.addCollection(vars.addPayload);
      }
      throw new Error("Invalid collection payload");
    },
    onSuccess: (_data, vars) => {
      toast.success(
        vars.collectionId
          ? "Collection entry updated."
          : "Added to your collection."
      );
      void queryClient.invalidateQueries({ queryKey: ["my-library", albumId] });
      void queryClient.invalidateQueries({ queryKey: ["my-collection"] });
      void queryClient.invalidateQueries({ queryKey: ["album", albumId] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["home"] });
      void queryClient.invalidateQueries({ queryKey: ["community-feed"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to save collection."
      );
    },
  });
}

export function useToggleReviewLike(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviewId,
      likedByMe,
    }: {
      reviewId: string;
      likedByMe: boolean;
    }) => {
      return likedByMe
        ? communityApi.unlikeReview(reviewId)
        : communityApi.likeReview(reviewId);
    },
    onMutate: async ({ reviewId, likedByMe }) => {
      await queryClient.cancelQueries({ queryKey: ["album-reviews", albumId] });
      const queries = queryClient.getQueriesData<Paginated<Review>>({
        queryKey: ["album-reviews", albumId],
      });

      queries.forEach(([key, old]) => {
        if (!old) return;
        queryClient.setQueryData<Paginated<Review>>(key, {
          ...old,
          data: old.data.map((r) =>
            r.id === reviewId
              ? {
                  ...r,
                  likedByMe: !likedByMe,
                  likeCount: Math.max(
                    0,
                    (r.likeCount ?? 0) + (likedByMe ? -1 : 1)
                  ),
                }
              : r
          ),
        });
      });

      return { queries };
    },
    onError: (err, _vars, ctx) => {
      ctx?.queries.forEach(([key, old]) => {
        queryClient.setQueryData(key, old);
      });
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update like."
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ["album-reviews", albumId],
      });
      void queryClient.invalidateQueries({ queryKey: ["home"] });
      void queryClient.invalidateQueries({ queryKey: ["community-feed"] });
    },
  });
}

export function useReviewComments(reviewId: string | null, page = 1) {
  return useQuery({
    queryKey: ["review-comments", reviewId, page],
    queryFn: () => communityApi.listComments(reviewId!, { page, limit: 20 }),
    enabled: Boolean(reviewId),
  });
}

export function useCreateComment(albumId: string, reviewId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: string) => communityApi.createComment(reviewId, body),
    onSuccess: () => {
      toast.success("Comment posted.");
      void queryClient.invalidateQueries({
        queryKey: ["review-comments", reviewId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["album-reviews", albumId],
      });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to post comment."
      );
    },
  });
}

export function useDeleteComment(albumId: string, reviewId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: string) => communityApi.deleteComment(commentId),
    onSuccess: () => {
      toast.success("Comment deleted.");
      void queryClient.invalidateQueries({
        queryKey: ["review-comments", reviewId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["album-reviews", albumId],
      });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete comment."
      );
    },
  });
}

export function useReportReview(reviewId: string) {
  return useMutation({
    mutationFn: (payload: {
      reasonCategory: ReportReasonCategory;
      details?: string;
    }) => communityApi.reportReview(reviewId, payload),
  });
}