import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  countryLabel,
  formatDuration,
  mapReleaseToRows,
  normalizeFormat,
  pickPrimaryLabel,
  pickRepresentativeRelease,
  summarizeAlbumFormats,
  summarizeReleaseFormat,
  type MbReleasePayload,
} from "./enrichment.logic";

const faceliftFixture = JSON.parse(
  readFileSync(join(__dirname, "__fixtures__", "mb-release-facelift.json"), "utf8")
) as MbReleasePayload;

test("normalizeFormat: vinyl, cd, cassette, digital, other, dan null/kosong", () => {
  assert.deepEqual(normalizeFormat('12" Vinyl'), { family: "vinyl", label: '12" Vinyl' });
  assert.deepEqual(normalizeFormat("Vinyl"), { family: "vinyl", label: "Vinyl" });
  assert.deepEqual(normalizeFormat("CD"), { family: "cd", label: "CD" });
  assert.deepEqual(normalizeFormat("Enhanced CD"), { family: "cd", label: "Enhanced CD" });
  assert.deepEqual(normalizeFormat("SACD"), { family: "cd", label: "SACD" });
  assert.deepEqual(normalizeFormat("Cassette"), { family: "cassette", label: "Cassette" });
  assert.deepEqual(normalizeFormat("Digital Media"), { family: "digital", label: "Digital" });
  assert.deepEqual(normalizeFormat("Blu-ray"), { family: "other", label: "Blu-ray" });
  assert.deepEqual(normalizeFormat("LaserDisc"), { family: "other", label: "LaserDisc" });
  assert.equal(normalizeFormat(null), null);
  assert.equal(normalizeFormat(""), null);
  assert.equal(normalizeFormat("   "), null);
});

test("summarizeReleaseFormat: gabung multi-disc dan multi-format", () => {
  assert.equal(summarizeReleaseFormat([{ format: '12" Vinyl' }, { format: '12" Vinyl' }]), '2×12" Vinyl');
  assert.equal(summarizeReleaseFormat([{ format: "CD" }, { format: "DVD" }]), "CD + DVD");
  assert.equal(summarizeReleaseFormat([{ format: "CD" }]), "CD");
  assert.equal(summarizeReleaseFormat([]), null);
  assert.equal(summarizeReleaseFormat([{ format: null }, { format: "" }]), null);
});

test("summarizeAlbumFormats: unik dan terurut tetap", () => {
  assert.deepEqual(
    summarizeAlbumFormats([
      { formatFamily: "digital" },
      { formatFamily: "cd" },
      { formatFamily: "vinyl" },
      { formatFamily: "cd" },
      { formatFamily: null },
      { formatFamily: "unknown_value" },
    ]),
    ["vinyl", "cd", "digital"]
  );
  assert.deepEqual(summarizeAlbumFormats([]), []);
});

test("pickRepresentativeRelease: prioritas Official -> tanggal awal -> non-digital -> track terbanyak -> mbid", () => {
  assert.equal(pickRepresentativeRelease([]), null);

  const picked = pickRepresentativeRelease([
    { id: "1", mbid: "b-mbid", status: "Bootleg", releaseDate: "1989", formatFamily: "vinyl", trackCount: 12 },
    { id: "2", mbid: "c-mbid", status: "Official", releaseDate: "1990-08-28", formatFamily: "digital", trackCount: 14 },
    { id: "3", mbid: "d-mbid", status: "Official", releaseDate: "1990-08-28", formatFamily: "cd", trackCount: 12 },
    { id: "4", mbid: "a-mbid", status: "Official", releaseDate: "1990-08-28", formatFamily: "vinyl", trackCount: 12 },
    { id: "5", mbid: "e-mbid", status: "Official", releaseDate: null, formatFamily: "cd", trackCount: 15 },
  ]);
  // id 3 & 4 sama-sama Official, tanggal 1990-08-28, non-digital, 12 track -> tie-break mbid terkecil ("a-mbid")
  assert.equal(picked?.id, "4");
});

test("pickPrimaryLabel: abaikan [no label] dan nilai kosong", () => {
  assert.deepEqual(
    pickPrimaryLabel([
      { "catalog-number": "NONE", label: { name: "[no label]" } },
      { "catalog-number": "CK 46075", label: { name: "Columbia" } },
    ]),
    { name: "Columbia", catalogNumber: "CK 46075" }
  );
  assert.equal(pickPrimaryLabel([{ label: { name: "[no label]" } }]), null);
  assert.equal(pickPrimaryLabel([]), null);
  assert.equal(pickPrimaryLabel(null), null);
});

test("mapReleaseToRows: fixture MusicBrainz asli (fallback recording.length, normalisasi title kosong)", () => {
  const mapped = mapReleaseToRows(faceliftFixture);
  assert.equal(mapped.format, '2×12" Vinyl');
  assert.equal(mapped.formatFamily, "vinyl");
  assert.equal(mapped.status, "Official");
  assert.equal(mapped.trackCount, 12);
  assert.deepEqual(mapped.labels, [{ name: "Legacy", catalogNumber: "19439783861" }]);
  assert.equal(mapped.media.length, 2);
  assert.equal(mapped.media[0].title, null); // "" -> null
  assert.equal(mapped.media[1].title, "Disc 2");
  // Track 1 length=null di fixture -> ambil dari recording.length (152000)
  assert.equal(mapped.media[0].tracks[0].lengthMs, 152000);
  assert.equal(mapped.media[0].tracks[0].number, "A1");
  assert.equal(mapped.media[0].tracks[0].recordingMbid, "2321497d-016b-4fa8-afb1-f9b2a2a38fb0");
});

test("mapReleaseToRows: data kotor (tanpa media, tanpa durasi, [no label]) tidak error", () => {
  const dirty = mapReleaseToRows({
    id: "00000000-0000-4000-8000-000000000001",
    title: "Dirty Release",
    "label-info": [{ label: { name: "[no label]" } }],
    media: [{ position: 1, format: null, tracks: [{ position: 1, title: "Unknown", length: null }] }],
  });
  assert.equal(dirty.format, null);
  assert.equal(dirty.formatFamily, null);
  assert.deepEqual(dirty.labels, []);
  assert.equal(dirty.media[0].tracks[0].lengthMs, null);
});

test("countryLabel & formatDuration", () => {
  assert.equal(countryLabel("XW"), "Worldwide");
  assert.equal(countryLabel("XE"), "Europe");
  assert.equal(countryLabel("US"), "United States");
  assert.equal(countryLabel("ZZZ"), "ZZZ");
  assert.equal(countryLabel(null), null);

  assert.equal(formatDuration(173000), "2:53");
  assert.equal(formatDuration(3661000), "1:01:01");
  assert.equal(formatDuration(null), null);
  assert.equal(formatDuration(-10), null);
});