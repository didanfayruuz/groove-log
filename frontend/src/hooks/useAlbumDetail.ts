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
  Paginated,
  ReportReasonCategory,
  Review,
  ReviewListParams,
  UpdateCollectionPayload,
} from "@/types/api";

export function useAlbumDetail(albumId: string) {
  return useQuery({
    queryKey: ["album", albumId],
    queryFn: () => albumsApi.detail(albumId),
    enabled: Boolean(albumId),
  });
}

export function useAlbumReviews(albumId: string, params: ReviewListParams) {
  return useQuery({
    queryKey: ["album-reviews", albumId, params.sort, params.page],
    queryFn: () => reviewsApi.listByAlbum(albumId, params),
    enabled: Boolean(albumId),
  });
}

export function useMyLibraryStatus(albumId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["my-library", albumId],
    queryFn: () => libraryApi.albumStatus(albumId),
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
    mutationFn: async (status: AlbumLibraryStatus | undefined) => {
      if (status?.inWishlist && status.wishlistItemId) {
        await libraryApi.removeWishlist(status.wishlistItemId);
        return false;
      }
      await libraryApi.addWishlist(albumId);
      return true;
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["my-library", albumId] });
      const prev = queryClient.getQueryData<AlbumLibraryStatus>([
        "my-library",
        albumId,
      ]);
      if (prev) {
        queryClient.setQueryData<AlbumLibraryStatus>(["my-library", albumId], {
          ...prev,
          inWishlist: !prev.inWishlist,
        });
      }
      return { prev };
    },
    onSuccess: (added) => {
      toast.success(added ? "Added to wishlist." : "Removed from wishlist.");
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(["my-library", albumId], ctx.prev);
      }
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update wishlist."
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-library", albumId] });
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
        return libraryApi.updateCollection(vars.collectionId, vars.updatePayload);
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
      void queryClient.invalidateQueries({ queryKey: ["album", albumId] });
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
                  likeCount: Math.max(0, (r.likeCount ?? 0) + (likedByMe ? -1 : 1)),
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
    queryFn: () =>
      communityApi.listComments(reviewId!, { page, limit: 20 }),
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