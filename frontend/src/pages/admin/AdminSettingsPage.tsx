import { useState } from "react";
import { Bell, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import UserAvatar from "@/components/shared/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useAdminPermissions } from "@/features/admin/useAdminMe";
import AuditLogTable from "@/components/admin/AuditLogTable";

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
  const { user: authUser } = useAuth();
  const { user: adminUser, permissions } = useAdminPermissions();

  // State preferensi UI sesuai desain Settings PNG
  const [displayName, setDisplayName] = useState(
    adminUser?.displayName ?? authUser?.displayName ?? "Admin GrooveLog"
  );
  const [email, setEmail] = useState(authUser?.email ?? "admin@groovelog.app");
  const [autoHideThreshold, setAutoHideThreshold] = useState("3");
  const [requireNote, setRequireNote] = useState(true);
  const [autoFlagKeywords, setAutoFlagKeywords] = useState(true);
  const [autoHideEnabled, setAutoHideEnabled] = useState(false);

  const [notifNewReport, setNotifNewReport] = useState(true);
  const [notifFlagged, setNotifFlagged] = useState(true);
  const [notifDaily, setNotifDaily] = useState(false);
  const [notifSuspended, setNotifSuspended] = useState(true);

  const handleSave = () => {
    // TODO: Sambungkan ke endpoint PATCH /api/admin/settings bila tersedia di backend
    toast.success("Preferensi admin disimpan secara lokal pada sesi ini.");
  };

  const handleReset = () => {
    setAutoHideThreshold("3");
    setRequireNote(true);
    setAutoFlagKeywords(true);
    setAutoHideEnabled(false);
    setNotifNewReport(true);
    setNotifFlagged(true);
    setNotifDaily(false);
    setNotifSuspended(true);
    toast.info("Pengaturan dikembalikan ke nilai awal.");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Pengaturan Admin</h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola profil staf, preferensi moderasi, notifikasi, dan audit log sistem.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kiri: Profil Admin + Preferensi Moderasi */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Profil Admin</h2>

            <div className="mt-4 flex items-center gap-4">
              <UserAvatar
                username={adminUser?.username ?? "admin"}
                displayName={displayName}
                avatarUrl={adminUser?.avatarUrl}
                size="lg"
                className="bg-amber-500 text-navy-950"
              />
              <div>
                <p className="text-sm font-semibold text-navy-900">
                  @{adminUser?.username ?? authUser?.username}
                </p>
                <p className="text-xs capitalize text-slate-500">
                  Role: {adminUser?.role ?? authUser?.role}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    toast.info("Ubah foto profil tersedia di halaman /profile.")
                  }
                  className="mt-1.5 text-xs font-semibold text-amber-600 hover:underline"
                >
                  Ubah foto
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">
                  Nama Tampilan
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                <select
                  value={autoHideThreshold}
                  onChange={(e) => setAutoHideThreshold(e.target.value)}
                  className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold text-navy-900"
                >
                  <option value="3">3 report</option>
                  <option value="5">5 report</option>
                  <option value="10">10 report</option>
                </select>
              </div>

              <ToggleRow
                label="Wajibkan catatan moderasi"
                description="Moderator wajib mengisi alasan 3–500 karakter pada setiap aksi"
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

          <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-navy-900" />
              <h2 className="text-base font-bold text-navy-900">Keamanan</h2>
            </div>

            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <p>Password terakhir diubah: 30 hari lalu</p>
              <p className="mt-1 flex items-center gap-1.5 font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Status 2FA: Terlindungi Cookie HttpOnly</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                toast.info("Fitur ganti password mengikuti alur akun di sistem Auth.")
              }
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-gray-50"
            >
              Ganti password
            </button>

            {/* Ringkasan permission dari GET /api/admin/me */}
            <div className="border-t border-gray-100 pt-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Hak Akses Sesi Aktif
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(permissions).map(([key, allowed]) => (
                  <span
                    key={key}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                      allowed
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-400 line-through"
                    }`}
                  >
                    {key}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Footer Sticky Action Bar */}
      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-xs sm:flex-row">
        <p className="text-xs font-medium text-slate-600">
          Perubahan langsung berlaku untuk semua moderator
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
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
          >
            Simpan perubahan
          </button>
        </div>
      </div>

      {/* Extension non-destruktif dari desain Settings PNG untuk memenuhi kebutuhan Audit Log pada roadmap */}
      <AuditLogTable />
    </div>
  );
}