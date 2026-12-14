import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminApi,
  type AdminAlbumsParams,
  type CreateAdminAlbumPayload,
  type UpdateAdminAlbumPayload,
} from "./adminApi";

export function useAdminAlbums(params: AdminAlbumsParams) {
  return useQuery({
    queryKey: ["admin", "albums", params],
    queryFn: () => adminApi.listAlbums(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminAlbumDetail(albumId?: string) {
  return useQuery({
    queryKey: ["admin", "album", albumId],
    queryFn: () => adminApi.getAlbum(albumId!),
    enabled: Boolean(albumId),
  });
}

export function useAdminArtists(q?: string) {
  return useQuery({
    queryKey: ["admin", "artists", q ?? ""],
    queryFn: () => adminApi.listArtists(q, 30),
  });
}

export function useAdminGenres(q?: string) {
  return useQuery({
    queryKey: ["admin", "genres", q ?? ""],
    queryFn: () => adminApi.listGenres(q, 30),
  });
}

export function useCreateAdminAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAdminAlbumPayload) => adminApi.createAlbum(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "albums"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "logs"] });
      queryClient.invalidateQueries({ queryKey: ["albums"] });
    },
  });
}

export function useUpdateAdminAlbum(albumId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateAdminAlbumPayload) =>
      adminApi.updateAlbum(albumId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "albums"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "album", albumId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "logs"] });
      queryClient.invalidateQueries({ queryKey: ["album", albumId] });
      queryClient.invalidateQueries({ queryKey: ["albums"] });
    },
  });
}

export function useDeleteAdminAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ albumId, reason }: { albumId: string; reason: string }) =>
      adminApi.deleteAlbum(albumId, { reason }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "albums"] });
      queryClient.removeQueries({ queryKey: ["admin", "album", variables.albumId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "logs"] });
      queryClient.removeQueries({ queryKey: ["album", variables.albumId] });
      queryClient.invalidateQueries({ queryKey: ["albums"] });
    },
  });
}