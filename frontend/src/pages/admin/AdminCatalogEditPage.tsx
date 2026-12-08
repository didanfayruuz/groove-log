import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import AlbumForm, {
  type AlbumFormSubmitPayload,
} from "@/components/admin/AlbumForm";
import { ErrorState } from "@/components/shared/States";
import { Skeleton } from "@/components/ui/skeleton";
import { extractApiErrorMessage } from "@/features/admin/adminApi";
import {
  useAdminAlbumDetail,
  useUpdateAdminAlbum,
} from "@/features/admin/useAdminAlbums";
import { useAdminPermissions } from "@/features/admin/useAdminMe";

export default function AdminCatalogEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { permissions } = useAdminPermissions();

  const albumQuery = useAdminAlbumDetail(id);
  const updateMutation = useUpdateAdminAlbum(id ?? "");

  if (albumQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (albumQuery.isError || !albumQuery.data) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white">
        <ErrorState
          message="Album tidak ditemukan atau gagal dimuat."
          onRetry={() => albumQuery.refetch()}
        />
      </div>
    );
  }

  const handleSubmit = async (payload: AlbumFormSubmitPayload) => {
    try {
      const updated = await updateMutation.mutateAsync(payload);
      toast.success(`Perubahan pada "${updated.title}" berhasil disimpan.`);
      navigate("/admin/catalog");
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Gagal memperbarui album."));
    }
  };

  return (
    <AlbumForm
      key={albumQuery.data.id}
      mode="edit"
      initialAlbum={albumQuery.data}
      isSubmitting={updateMutation.isPending}
      canManageCatalog={permissions.canManageCatalog}
      onSubmit={handleSubmit}
      onCancel={() => navigate("/admin/catalog")}
    />
  );
}