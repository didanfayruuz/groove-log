import { useEffect, useState } from "react";

type AvatarSize = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-lg",
};

export interface UserAvatarProps {
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  size?: AvatarSize;
  className?: string;
}

export default function UserAvatar({
  username,
  displayName,
  avatarUrl,
  size = "md",
  className = "",
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);

  // Reset status error jika URL avatar berubah (mis. setelah edit profil atau ganti akun)
  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const label = displayName?.trim() || username;
  const initial = label.charAt(0).toUpperCase() || "?";
  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl && !imgError) {
    return (
      <img
        src={avatarUrl}
        alt={label}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`shrink-0 rounded-full object-cover ${sizeClass} ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gray-200 font-semibold text-navy-900 ${sizeClass} ${className}`}
    >
      {initial}
    </span>
  );
}