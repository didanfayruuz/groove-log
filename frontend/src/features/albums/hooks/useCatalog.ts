import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { albumsApi, genresApi } from "@/services/api";
import type { AlbumListParams } from "@/types/api";

/** Fetch paginated, filtered album catalog with previous data preserved between page transitions. */
export function useAlbums(params: AlbumListParams) {
  return useQuery({
    queryKey: ["albums", params],
    queryFn: () => albumsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

/** Fetch top genres for the catalog filter dropdown. */
export function useGenres() {
  return useQuery({
    queryKey: ["genres"],
    queryFn: async () => {
      const res = await genresApi.list();
      return res.data;
    },
    staleTime: 10 * 60 * 1000,
  });
}
