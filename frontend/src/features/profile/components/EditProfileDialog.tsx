import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, X } from "lucide-react";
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
  const [profileVisibility, setProfileVisibility] =
    useState<Visibility>("public");
  const [collectionVisibility, setCollectionVisibility] =
    useState<Visibility>("public");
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
      toast.success("Profile updated successfully!");
      onClose();
      if (!isOwnRoute && updated.username !== profile.username) {
        navigate(`/users/${updated.username}`, { replace: true });
      }
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.code === "USERNAME_COOLDOWN") {
          setError(
            err.message ||
              "Username was recently changed. Please wait 30 days before changing it again."
          );
          return;
        }
        if (err.code === "USERNAME_TAKEN") {
          setError(err.message || "This username is already taken.");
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
      setError("Failed to update profile. Please try again.");
    },
  });

  if (!open) return null;

  const trimmedAvatar = avatarUrl.trim();
  const previewAvatar =
    trimmedAvatar && isValidHttpUrl(trimmedAvatar) ? trimmedAvatar : null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextDisplayName = displayName.trim();
    const nextUsername = username.trim().toLowerCase();
    const nextBio = bio.trim();
    const nextLocation = location.trim();

    if (nextDisplayName.length > 60) {
      setError("Display name must be at most 60 characters.");
      return;
    }
    if (nextUsername.length < 3 || nextUsername.length > 30) {
      setError("Username must be between 3 and 30 characters.");
      return;
    }
    if (!USERNAME_REGEX.test(nextUsername)) {
      setError(
        "Username can only contain lowercase letters, numbers, and underscores (_)."
      );
      return;
    }
    if (nextBio.length > 200) {
      setError("Bio must be at most 200 characters.");
      return;
    }
    if (nextLocation.length > 100) {
      setError("Location must be at most 100 characters.");
      return;
    }
    if (trimmedAvatar) {
      if (trimmedAvatar.length > 500) {
        setError("Avatar URL must be at most 500 characters.");
        return;
      }
      if (!isValidHttpUrl(trimmedAvatar)) {
        setError("Avatar URL must start with http:// or https://.");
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
    "h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-navy-950 placeholder:text-slate-400 outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Profile"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-160 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 sm:px-8 sm:pt-7">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
              Edit Profile
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Make your profile feel more like you.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-navy-950"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="edit-profile-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-6 py-2 sm:px-8"
          noValidate
        >
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Top 2-Column Section: Avatar (kiri) + Display name, Username, Location (kanan) */}
          <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-12">
            {/* Avatar Column */}
            <div className="flex flex-col items-center justify-center pt-1 text-center sm:col-span-5">
              <UserAvatar
                username={username || profile.username}
                displayName={displayName || profile.displayName}
                avatarUrl={previewAvatar}
                size="lg"
              />

              <button
                type="button"
                onClick={() => setShowPhotoInput((prev) => !prev)}
                className="mt-3.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
              >
                {showPhotoInput ? "Hide URL field" : "Change photo"}
              </button>

              {(avatarUrl || profile.avatarUrl) && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatarUrl("");
                    setShowPhotoInput(false);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-red-600 transition hover:text-red-700"
                >
                  <Trash2 size={12} />
                  Remove photo
                </button>
              )}

              <p className="mt-2 text-[11px] text-slate-400">
                Image URL · http(s)://
              </p>
            </div>

            {/* Identity Fields Column */}
            <div className="space-y-4 sm:col-span-7">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-display-name"
                  className="block text-xs font-semibold text-navy-900"
                >
                  Display name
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

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-username"
                  className="block text-xs font-semibold text-navy-900"
                >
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
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-location"
                  className="block text-xs font-semibold text-navy-900"
                >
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
            </div>
          </div>

          {/* Expandable Avatar URL Input */}
          {showPhotoInput && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <label
                htmlFor="edit-avatar-url"
                className="block text-xs font-semibold text-navy-900"
              >
                Avatar Image URL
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
              <p className="text-[11px] text-slate-500">
                Paste a direct image link (http:// or https://, max 500 characters).
              </p>
            </div>
          )}

          {/* Bio Section */}
          <div className="space-y-1.5">
            <label
              htmlFor="edit-bio"
              className="block text-xs font-semibold text-navy-900"
            >
              Bio
            </label>
            <div className="relative">
              <textarea
                id="edit-bio"
                rows={4}
                maxLength={200}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell other collectors about your music taste..."
                className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3.5 pt-3 pb-8 text-sm text-navy-950 placeholder:text-slate-400 outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
              <span className="pointer-events-none absolute right-3.5 bottom-2.5 text-xs text-slate-400">
                {bio.length} / 200
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Tell the community a little about your taste in music.
            </p>
          </div>

          {/* Profile Visibility Cards (sesuai Figma) */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-navy-900">
              Profile visibility
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    value: "public",
                    title: "Public",
                    description: "Anyone can see your reviews and collection",
                  },
                  {
                    value: "private",
                    title: "Private",
                    description:
                      "Only you can see your reviews, collection and wishlist",
                  },
                ] as const
              ).map((opt) => {
                const isActive = profileVisibility === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setProfileVisibility(opt.value)}
                    aria-pressed={isActive}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      isActive
                        ? "border-brand bg-brand/5 ring-1 ring-brand/20"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        isActive ? "text-brand" : "text-navy-950"
                      }`}
                    >
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Collection Visibility (segmented pill ringkas tanpa dropdown) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="text-xs font-medium text-slate-600">
                Collection visibility
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {(["public", "private"] as const).map((vis) => {
                  const active = collectionVisibility === vis;
                  return (
                    <button
                      key={vis}
                      type="button"
                      onClick={() => setCollectionVisibility(vis)}
                      aria-pressed={active}
                      className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition ${
                        active
                          ? "bg-white text-brand shadow-xs"
                          : "text-slate-500 hover:text-navy-900"
                      }`}
                    >
                      {vis}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="pt-1 text-xs text-slate-400">
              Email is not editable. Username must be unique and can only be
              changed once every 30 days.
            </p>
          </div>
        </form>

        {/* Footer (selalu terlihat di bawah) */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-white px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-profile-form"
            disabled={mutation.isPending}
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mutation.isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}