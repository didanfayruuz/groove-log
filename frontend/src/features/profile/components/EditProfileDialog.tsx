import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ApiError, profileApi } from "@/services/api";
import type { UpdateProfilePayload, UserProfile, Visibility } from "@/types/api";
import UserAvatar from "@/components/shared/UserAvatar";

interface EditProfileDialogProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  isOwnRoute: boolean;
}

const USERNAME_REGEX = /^[a-z0-9_]+$/;

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function EditProfileDialog({
  open,
  onClose,
  profile,
  isOwnRoute,
}: EditProfileDialogProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [showPhotoInput, setShowPhotoInput] = useState(false);
  const [profileVisibility, setProfileVisibility] = useState<Visibility>("public");
  const [collectionVisibility, setCollectionVisibility] = useState<Visibility>("public");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName(profile.displayName ?? "");
    setUsername(profile.username);
    setBio(profile.bio ?? "");
    setLocation(profile.location ?? "");
    setAvatarUrl(profile.avatarUrl ?? "");
    setShowPhotoInput(false);
    setProfileVisibility(profile.profileVisibility ?? "public");
    setCollectionVisibility(profile.collectionVisibility ?? "public");
    setError(null);
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const mutation = useMutation({
    mutationFn: (payload: UpdateProfilePayload) => profileApi.updateMe(payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["community-feed"] });
      queryClient.invalidateQueries({ queryKey: ["top-curators"] });
      toast.success("Profil berhasil diperbarui!");
      onClose();
      if (!isOwnRoute && updated.username !== profile.username) {
        navigate(`/users/${updated.username}`, { replace: true });
      }
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.code === "USERNAME_COOLDOWN") {
          setError(
            err.message || "Username baru saja diubah. Tunggu masa cooldown 30 hari sebelum mengganti lagi."
          );
          return;
        }
        if (err.code === "USERNAME_TAKEN") {
          setError(err.message || "Username sudah digunakan oleh pengguna lain.");
          return;
        }
        if (Array.isArray(err.details) && err.details.length > 0) {
          const first = err.details[0] as { message?: unknown } | undefined;
          if (typeof first?.message === "string" && first.message.trim()) {
            setError(first.message);
            return;
          }
        }
        setError(err.message);
        return;
      }
      setError("Gagal memperbarui profil. Coba lagi.");
    },
  });

  if (!open) return null;

  const trimmedAvatar = avatarUrl.trim();
  const previewAvatar = trimmedAvatar && isValidHttpUrl(trimmedAvatar) ? trimmedAvatar : null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextDisplayName = displayName.trim();
    const nextUsername = username.trim().toLowerCase();
    const nextBio = bio.trim();
    const nextLocation = location.trim();

    if (nextDisplayName.length > 60) {
      setError("Display name maksimal 60 karakter.");
      return;
    }
    if (nextUsername.length < 3 || nextUsername.length > 30) {
      setError("Username harus antara 3 hingga 30 karakter.");
      return;
    }
    if (!USERNAME_REGEX.test(nextUsername)) {
      setError("Username hanya boleh berisi huruf kecil, angka, dan underscore (_).");
      return;
    }
    if (nextBio.length > 200) {
      setError("Bio maksimal 200 karakter.");
      return;
    }
    if (nextLocation.length > 100) {
      setError("Location maksimal 100 karakter.");
      return;
    }
    if (trimmedAvatar) {
      if (trimmedAvatar.length > 500) {
        setError("URL foto maksimal 500 karakter.");
        return;
      }
      if (!isValidHttpUrl(trimmedAvatar)) {
        setError("URL foto harus diawali dengan http:// atau https://.");
        return;
      }
    }

    const payload: UpdateProfilePayload = {
      displayName: nextDisplayName || nextUsername,
      bio: nextBio || null,
      location: nextLocation || null,
      avatarUrl: trimmedAvatar ? trimmedAvatar : null,
      profileVisibility,
      collectionVisibility,
    };

    if (nextUsername !== profile.username) {
      payload.username = nextUsername;
    }

    mutation.mutate(payload);
  };

  const inputClass =
    "w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Profile"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-bold text-navy-950">Edit Profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-gray-100 hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-6 py-5" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Avatar Section */}
          <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <div className="flex items-center gap-4">
              <UserAvatar
                username={username || profile.username}
                displayName={displayName || profile.displayName}
                avatarUrl={previewAvatar}
                size="lg"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoInput((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-gray-100"
                >
                  <Camera size={14} />
                  Change photo
                </button>
                {(avatarUrl || profile.avatarUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarUrl("");
                      setShowPhotoInput(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                    Remove photo
                  </button>
                )}
              </div>
            </div>

            {showPhotoInput && (
              <div className="space-y-1">
                <label htmlFor="edit-avatar-url" className="block text-xs font-medium text-slate-600">
                  Avatar Image URL (http:// atau https://, maks 500 karakter)
                </label>
                <input
                  id="edit-avatar-url"
                  type="url"
                  maxLength={500}
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className={inputClass}
                />
              </div>
            )}
          </div>

          {/* Display Name */}
          <div className="space-y-1">
            <label htmlFor="edit-display-name" className="block text-sm font-semibold text-navy-900">
              Display Name
            </label>
            <input
              id="edit-display-name"
              type="text"
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your public name"
              className={inputClass}
            />
          </div>

          {/* Username */}
          <div className="space-y-1">
            <label htmlFor="edit-username" className="block text-sm font-semibold text-navy-900">
              Username
            </label>
            <input
              id="edit-username"
              type="text"
              maxLength={30}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username"
              className={inputClass}
            />
            <p className="text-xs text-slate-500">
              Username hanya dapat diubah sekali setiap 30 hari (huruf kecil, angka, dan underscore).
            </p>
          </div>

          {/* Bio */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="edit-bio" className="block text-sm font-semibold text-navy-900">
                Bio
              </label>
              <span className="text-xs text-slate-400">{bio.length}/200</span>
            </div>
            <textarea
              id="edit-bio"
              rows={3}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell other collectors about your music taste..."
              className={inputClass}
            />
          </div>

          {/* Location */}
          <div className="space-y-1">
            <label htmlFor="edit-location" className="block text-sm font-semibold text-navy-900">
              Location
            </label>
            <input
              id="edit-location"
              type="text"
              maxLength={100}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, Country"
              className={inputClass}
            />
          </div>

          {/* Privacy Toggles */}
          <div className="grid gap-3 pt-1 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="edit-profile-vis" className="block text-sm font-semibold text-navy-900">
                Profile Visibility
              </label>
              <select
                id="edit-profile-vis"
                value={profileVisibility}
                onChange={(e) => setProfileVisibility(e.target.value as Visibility)}
                className={inputClass}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-collection-vis" className="block text-sm font-semibold text-navy-900">
                Collection Visibility
              </label>
              <select
                id="edit-collection-vis"
                value={collectionVisibility}
                onChange={(e) => setCollectionVisibility(e.target.value as Visibility)}
                className={inputClass}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mutation.isPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}