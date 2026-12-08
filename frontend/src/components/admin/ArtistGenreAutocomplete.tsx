import { useState } from "react";
import { Plus, X } from "lucide-react";
import {
  useAdminArtists,
  useAdminGenres,
} from "@/features/admin/useAdminAlbums";

export interface SelectedArtistItem {
  id?: string;
  name: string;
}

export interface SelectedGenreItem {
  id?: string;
  name: string;
}

interface ArtistPickerProps {
  selected: SelectedArtistItem[];
  onChange: (next: SelectedArtistItem[]) => void;
  disabled?: boolean;
}

export function ArtistAutocomplete({
  selected,
  onChange,
  disabled,
}: ArtistPickerProps) {
  const [query, setQuery] = useState("");
  const { data: options = [] } = useAdminArtists(query.trim() || undefined);

  const addExisting = (id: string, name: string) => {
    if (selected.some((s) => s.id === id || s.name.toLowerCase() === name.toLowerCase())) {
      return;
    }
    onChange([...selected, { id, name }]);
    setQuery("");
  };

  const addCustom = () => {
    const clean = query.trim();
    if (!clean) return;
    if (selected.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setQuery("");
      return;
    }
    onChange([...selected, { name: clean }]);
    setQuery("");
  };

  const removeAt = (idx: number) => {
    onChange(selected.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          disabled={disabled}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder="Cari atau ketik nama artis baru..."
          className="h-10 flex-1 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500 disabled:bg-gray-50"
        />
        <button
          type="button"
          disabled={disabled || !query.trim()}
          onClick={addCustom}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-navy-900 hover:bg-gray-50 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah</span>
        </button>
      </div>

      {/* Dropdown saran dari GET /api/admin/artists */}
      {query.trim().length > 0 && options.length > 0 && (
        <div className="max-h-40 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => addExisting(opt.id, opt.name)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-amber-50"
            >
              <span className="font-medium text-navy-900">{opt.name}</span>
              <span className="text-[11px] text-slate-400">Database</span>
            </button>
          ))}
        </div>
      )}

      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((artist, idx) => (
            <span
              key={`${artist.id ?? artist.name}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"
            >
              <span>{artist.name}</span>
              {!artist.id && (
                <span className="rounded bg-amber-200/70 px-1 text-[10px]">Baru</span>
              )}
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeAt(idx)}
                aria-label={`Hapus ${artist.name}`}
                className="hover:text-red-600"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

interface GenrePickerProps {
  selected: SelectedGenreItem[];
  onChange: (next: SelectedGenreItem[]) => void;
  disabled?: boolean;
}

export function GenreAutocomplete({
  selected,
  onChange,
  disabled,
}: GenrePickerProps) {
  const [query, setQuery] = useState("");
  const { data: options = [] } = useAdminGenres(query.trim() || undefined);

  const addExisting = (id: string, name: string) => {
    if (selected.some((s) => s.id === id || s.name.toLowerCase() === name.toLowerCase())) {
      return;
    }
    onChange([...selected, { id, name }]);
    setQuery("");
  };

  const addCustom = () => {
    const clean = query.trim().toLowerCase();
    if (!clean) return;
    if (selected.some((s) => s.name.toLowerCase() === clean)) {
      setQuery("");
      return;
    }
    onChange([...selected, { name: clean }]);
    setQuery("");
  };

  const removeAt = (idx: number) => {
    onChange(selected.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          disabled={disabled}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder="Contoh: rock, jazz, synth-pop..."
          className="h-10 flex-1 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500 disabled:bg-gray-50"
        />
        <button
          type="button"
          disabled={disabled || !query.trim()}
          onClick={addCustom}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-navy-900 hover:bg-gray-50 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>+ Tambah</span>
        </button>
      </div>

      {query.trim().length > 0 && options.length > 0 && (
        <div className="max-h-36 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => addExisting(opt.id, opt.name)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-emerald-50"
            >
              <span className="font-medium text-navy-900">{opt.name}</span>
              <span className="text-[11px] text-slate-400">Pilih</span>
            </button>
          ))}
        </div>
      )}

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((g, idx) => (
            <span
              key={`${g.id ?? g.name}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-navy-900"
            >
              <span>{g.name}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeAt(idx)}
                aria-label={`Hapus genre ${g.name}`}
                className="hover:text-red-600"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}