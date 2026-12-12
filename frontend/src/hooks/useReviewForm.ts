import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reviewsApi } from "@/services/api";
import type { OwnReview, ReviewPayload } from "@/types/api";

export function useSaveReview(albumId: string) {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["album", albumId] });
    void queryClient.invalidateQueries({ queryKey: ["album-reviews", albumId] });
    void queryClient.invalidateQueries({ queryKey: ["my-review", albumId] });
    void queryClient.invalidateQueries({ queryKey: ["home"] });
    void queryClient.invalidateQueries({ queryKey: ["community-feed"] });
    void queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
    void queryClient.invalidateQueries({ queryKey: ["profile-reviews"] });
  };

  return useMutation({
    mutationFn: async (vars: {
      existingReview?: OwnReview | null;
      payload: ReviewPayload;
    }) => {
      const { existingReview, payload } = vars;

      if (existingReview) {
        // PATCH hanya mengirim field yang berubah
        const patch: Partial<ReviewPayload> = {};
        if (payload.rating !== existingReview.rating) {
          patch.rating = payload.rating;
        }
        const nextBody = payload.body ?? null;
        if (nextBody !== existingReview.body) {
          patch.body = nextBody;
        }
        if (payload.visibility && payload.visibility !== existingReview.visibility) {
          patch.visibility = payload.visibility;
        }
        if (Object.keys(patch).length === 0) {
          return existingReview;
        }
        return reviewsApi.update(existingReview.id, patch);
      }

      return reviewsApi.create(albumId, payload);
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(["my-review", albumId], saved);
      invalidateAll();
    },
  });
}

export function useDeleteReview(albumId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reviewId: string) => reviewsApi.remove(reviewId),
    onSuccess: () => {
      queryClient.setQueryData(["my-review", albumId], null);
      void queryClient.invalidateQueries({ queryKey: ["album", albumId] });
      void queryClient.invalidateQueries({ queryKey: ["album-reviews", albumId] });
      void queryClient.invalidateQueries({ queryKey: ["home"] });
      void queryClient.invalidateQueries({ queryKey: ["community-feed"] });
      void queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["profile-reviews"] });
    },
  });
}