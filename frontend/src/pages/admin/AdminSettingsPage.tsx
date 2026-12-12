import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import UserAvatar from "@/components/shared/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useAdminPermissions } from "@/features/admin/useAdminMe";
import { ApiError, profileApi } from "@/services/api";
import type { UpdateProfilePayload } from "@/types/api";

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-medium text-navy-900">{label}</p>
        {description && <p className="text-xs text-slate-500">{description}</p>}
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded accent-amber-500"
      />
    </label>
  );
}

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { user: authUser } = useAuth();
  const { user: adminUser } = useAdminPermissions();

  const [draftDisplayName, setDraftDisplayName] = useState<string | null>(null);
  const [draftUsername, setDraftUsername] = useState<string | null>(null);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const displayName =
    draftDisplayName ?? adminUser?.displayName ?? authUser?.displayName ?? "";
  const username =
    draftUsername ?? adminUser?.username ?? authUser?.username ?? "";
  const email = authUser?.email ?? "";
  const avatarUrl =
    draftAvatarUrl ?? adminUser?.avatarUrl ?? authUser?.avatarUrl ?? "";

  const [autoHideThreshold, setAutoHideThreshold] = useState("3");
  const [requireNote, setRequireNote] = useState(true);
  const [autoFlagKeywords, setAutoFlagKeywords] = useState(true);
  const [autoHideEnabled, setAutoHideEnabled] = useState(false);

  const [notifNewReport, setNotifNewReport] = useState(true);
  const [notifFlagged, setNotifFlagged] = useState(true);
  const [notifDaily, setNotifDaily] = useState(false);
  const [notifSuspended, setNotifSuspended] = useState(true);

  const updateProfileMutation = useMutation({
    mutationFn: (payload: UpdateProfilePayload) => profileApi.updateMe(payload),
    onSuccess: (updated) => {
      setDraftDisplayName(null);
      setDraftUsername(null);
      setDraftAvatarUrl(null);
      setProfileError(null);
      queryClient.setQueryData(["profile", updated.username], updated);
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "me"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profil admin berhasil diperbarui!");
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : "Gagal memperbarui profil admin.";
      setProfileError(msg);
      toast.error(msg);
    },
  });

  const handleSave = () => {
    setProfileError(null);
    const trimmedDisplay = displayName.trim();
    const trimmedUsername = username.trim().toLowerCase();
    const trimmedAvatar = avatarUrl.trim();

    if (!trimmedDisplay) {
      setProfileError("Nama tampilan wajib diisi.");
      return;
    }
    if (!/^[a-z0-9_]{3,30}$/.test(trimmedUsername)) {
      setProfileError("Username harus 3–30 karakter (huruf kecil, angka, atau underscore).");
      return;
    }
    if (trimmedAvatar && !/^https?:\/\/\S+$/i.test(trimmedAvatar)) {
      setProfileError("URL foto profil harus diawali http:// atau https://.");
      return;
    }

    updateProfileMutation.mutate({
      displayName: trimmedDisplay,
      username: trimmedUsername,
      avatarUrl: trimmedAvatar || null,
    });
  };

  const handleReset = () => {
    setDraftDisplayName(null);
    setDraftUsername(null);
    setDraftAvatarUrl(null);
    setProfileError(null);
    setAutoHideThreshold("3");
    setRequireNote(true);
    setAutoFlagKeywords(true);
    setAutoHideEnabled(false);
    setNotifNewReport(true);
    setNotifFlagged(true);
    setNotifDaily(false);
    setNotifSuspended(true);
    toast.info("Perubahan dibatalkan.");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Pengaturan Admin</h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola profil staf, preferensi moderasi, dan notifikasi sistem.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kiri: Profil Admin + Preferensi Moderasi */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-navy-900">Profil Admin</h2>
              <button
                type="button"
                onClick={handleSave}
                disabled={updateProfileMutation.isPending}
                className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
              >
                {updateProfileMutation.isPending ? "Menyimpan..." : "Simpan profil"}
              </button>
            </div>

            {profileError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {profileError}
              </div>
            )}

            <div className="mt-4 flex items-center gap-4">
              <UserAvatar
                username={username || "admin"}
                displayName={displayName}
                avatarUrl={avatarUrl || null}
                size="lg"
                className="bg-amber-500 text-navy-950"
              />
              <div>
                <p className="text-sm font-semibold text-navy-900">@{username || "admin"}</p>
                <p className="text-xs capitalize text-slate-500">
                  Role: {adminUser?.role ?? authUser?.role}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-display-name"
                  className="mb-1.5 block text-xs font-semibold uppercase text-slate-500"
                >
                  Nama Tampilan
                </label>
                <input
                  id="admin-display-name"
                  type="text"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDraftDisplayName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-username"
                  className="mb-1.5 block text-xs font-semibold uppercase text-slate-500"
                >
                  Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  maxLength={30}
                  value={username}
                  onChange={(e) => setDraftUsername(e.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-semibold uppercase text-slate-500"
                >
                  Email (Read-only)
                </label>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  disabled
                  className="h-10 w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-slate-500"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="admin-avatar-url"
                    className="block text-xs font-semibold uppercase text-slate-500"
                  >
                    URL Foto Profil
                  </label>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setDraftAvatarUrl("")}
                      className="text-[11px] font-semibold text-red-600 hover:underline"
                    >
                      Hapus foto
                    </button>
                  )}
                </div>
                <input
                  id="admin-avatar-url"
                  type="url"
                  maxLength={500}
                  value={avatarUrl}
                  onChange={(e) => setDraftAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Preferensi Moderasi</h2>

            <div className="mt-4 space-y-3 divide-y divide-gray-100">
              <div className="flex items-center justify-between gap-4 pb-3">
                <div>
                  <p className="text-sm font-medium text-navy-900">
                    Auto-hide setelah N report
                  </p>
                  <p className="text-xs text-slate-500">
                    Ambang batas laporan terbuka sebelum ditandai prioritas tinggi
                  </p>
                </div>
                <div className="relative shrink-0">
                  <select
                    aria-label="Ambang batas auto-hide"
                    value={autoHideThreshold}
                    onChange={(e) => setAutoHideThreshold(e.target.value)}
                    className="h-9 cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-sm font-semibold text-navy-900 outline-none focus:border-amber-500"
                  >
                    <option value="3">3 report</option>
                    <option value="5">5 report</option>
                    <option value="10">10 report</option>
                  </select>
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>

              <ToggleRow
                label="Wajibkan catatan moderasi"
                description="Admin wajib mengisi alasan 3–500 karakter pada setiap aksi"
                checked={requireNote}
                onChange={setRequireNote}
              />
              <ToggleRow
                label="Auto-flag kata kunci"
                description="Sorot review yang mengandung kata terlarang secara otomatis"
                checked={autoFlagKeywords}
                onChange={setAutoFlagKeywords}
              />
              <ToggleRow
                label="Sembunyikan otomatis setelah 3 report"
                checked={autoHideEnabled}
                onChange={setAutoHideEnabled}
              />
            </div>
          </section>
        </div>

        {/* Kanan: Notifikasi + Keamanan + Matriks Izin */}
        <div className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-bold text-navy-900">Notifikasi</h2>
            </div>

            <div className="mt-3 divide-y divide-gray-100">
              <ToggleRow
                label="Report baru masuk"
                checked={notifNewReport}
                onChange={setNotifNewReport}
              />
              <ToggleRow
                label="Review di-flag"
                checked={notifFlagged}
                onChange={setNotifFlagged}
              />
              <ToggleRow
                label="Ringkasan harian"
                checked={notifDaily}
                onChange={setNotifDaily}
              />
              <ToggleRow
                label="Akun suspended"
                checked={notifSuspended}
                onChange={setNotifSuspended}
              />
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              KEAMANAN
            </h2>

            <p className="text-xs text-slate-500">Password terakhir diubah 12 Nov 2026</p>

            <button
              type="button"
              onClick={() =>
                toast.info("Fitur ganti password mengikuti alur akun di sistem Auth.")
              }
              className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold text-navy-950 transition hover:bg-gray-50"
            >
              Ganti password
            </button>

            <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
              <div>
                <p className="text-sm font-medium text-navy-950">Autentikasi dua faktor</p>
                <p className="text-xs text-slate-400">Aktif sejak 03 Des 2026</p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Aktif
              </span>
            </div>
          </section>
        </div>
      </div>

      {/* Footer Sticky Action Bar */}
      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-xs sm:flex-row">
        <p className="text-xs font-medium text-slate-600">
          Profil admin tersimpan langsung ke database GrooveLog
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gray-50"
          >
            Batalkan
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={updateProfileMutation.isPending}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
          >
            {updateProfileMutation.isPending ? "Menyimpan..." : "Simpan perubahan"}
          </button>
        </div>
      </div>
    </div>
  );
}
