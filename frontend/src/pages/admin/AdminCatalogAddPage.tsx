import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AlbumForm, {
  type AlbumFormSubmitPayload,
} from "@/components/admin/AlbumForm";
import { extractApiErrorMessage } from "@/features/admin/adminApi";
import { useCreateAdminAlbum } from "@/features/admin/useAdminAlbums";
import { useAdminPermissions } from "@/features/admin/useAdminMe";

export default function AdminCatalogAddPage() {
  const navigate = useNavigate();
  const { permissions } = useAdminPermissions();
  const createMutation = useCreateAdminAlbum();

  const handleSubmit = async (payload: AlbumFormSubmitPayload) => {
    try {
      const created = await createMutation.mutateAsync(payload);
      toast.success(`Album "${created.title}" berhasil ditambahkan ke katalog.`);
      navigate(`/admin/catalog/${created.id}/edit`, { replace: true });
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Gagal menambahkan album."));
    }
  };

  return (
    <AlbumForm
      mode="create"
      isSubmitting={createMutation.isPending}
      canManageCatalog={permissions.canManageCatalog}
      onSubmit={handleSubmit}
      onCancel={() => navigate("/admin/catalog")}
    />
  );
}