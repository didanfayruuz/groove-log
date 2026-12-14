import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildLogMetadata,
  buildPermissions,
  canChangeUserRole,
  canChangeUserStatus,
  canManageCatalog,
  computeChangedFields,
  deriveReleaseYear,
  parseLogDateRange,
  shapeUserForActor,
  wouldRemoveLastActiveAdmin,
  type AlbumComparableSnapshot,
} from "./admin.policy";

const adminActor = { id: "a-1", role: "admin" as const };
const memberActor = { id: "u-9", role: "member" as const };

test("canChangeUserStatus: diri sendiri & status tidak berubah ditolak", () => {
  const selfRes = canChangeUserStatus({
    actor: adminActor,
    target: { id: "a-1", role: "admin", status: "active" },
    newStatus: "suspended",
  });
  assert.equal(selfRes.ok, false);
  if (!selfRes.ok) assert.equal(selfRes.code, "CANNOT_MODIFY_SELF");

  const sameRes = canChangeUserStatus({
    actor: adminActor,
    target: { id: "u-1", role: "member", status: "active" },
    newStatus: "active",
  });
  assert.equal(sameRes.ok, false);
  if (!sameRes.ok) assert.equal(sameRes.code, "STATUS_UNCHANGED");
});

test("canChangeUserStatus: hanya admin, mendukung suspend/ban/unban", () => {
  // Member ditolak
  const byMember = canChangeUserStatus({
    actor: memberActor,
    target: { id: "u-1", role: "member", status: "active" },
    newStatus: "suspended",
  });
  assert.equal(byMember.ok, false);
  if (!byMember.ok) assert.equal(byMember.code, "ADMIN_ONLY_ACTION");

  // Admin boleh suspend, ban, activate, dan unban (banned -> active / suspended)
  assert.equal(
    canChangeUserStatus({
      actor: adminActor,
      target: { id: "u-1", role: "member", status: "active" },
      newStatus: "suspended",
    }).ok,
    true
  );
  assert.equal(
    canChangeUserStatus({
      actor: adminActor,
      target: { id: "u-1", role: "member", status: "active" },
      newStatus: "banned",
    }).ok,
    true
  );
  assert.equal(
    canChangeUserStatus({
      actor: adminActor,
      target: { id: "u-1", role: "member", status: "banned" },
      newStatus: "active",
    }).ok,
    true
  );
  assert.equal(
    canChangeUserStatus({
      actor: adminActor,
      target: { id: "u-1", role: "member", status: "banned" },
      newStatus: "suspended",
    }).ok,
    true
  );
});

test("canChangeUserRole: hanya admin, tidak boleh diri sendiri, tidak boleh promosi user non-aktif", () => {
  const byMember = canChangeUserRole({
    actor: memberActor,
    target: { id: "u-1", role: "member", status: "active" },
    newRole: "admin",
  });
  assert.equal(byMember.ok, false);
  if (!byMember.ok) assert.equal(byMember.code, "ADMIN_ONLY_ACTION");

  const selfRole = canChangeUserRole({
    actor: adminActor,
    target: { id: "a-1", role: "admin", status: "active" },
    newRole: "member",
  });
  assert.equal(selfRole.ok, false);
  if (!selfRole.ok) assert.equal(selfRole.code, "CANNOT_MODIFY_SELF");

  const promoteSuspended = canChangeUserRole({
    actor: adminActor,
    target: { id: "u-1", role: "member", status: "suspended" },
    newRole: "admin",
  });
  assert.equal(promoteSuspended.ok, false);
  if (!promoteSuspended.ok) assert.equal(promoteSuspended.code, "TARGET_NOT_ACTIVE");

  assert.equal(
    canChangeUserRole({
      actor: adminActor,
      target: { id: "u-1", role: "member", status: "active" },
      newRole: "admin",
    }).ok,
    true
  );
});

test("canManageCatalog & buildPermissions & shapeUserForActor", () => {
  assert.equal(canManageCatalog({ actor: adminActor }).ok, true);
  assert.equal(canManageCatalog({ actor: memberActor }).ok, false);

  assert.equal(buildPermissions("admin").canManageCatalog, true);
  assert.equal(buildPermissions("admin").canHideReviews, true);
  assert.equal(buildPermissions("member").canManageCatalog, false);
  assert.equal(buildPermissions("member").canHideReviews, false);

  const sample = { id: "u-1", username: "rina", email: "rina@groovelog.local" };
  assert.equal(shapeUserForActor(sample, adminActor).email, "rina@groovelog.local");
  assert.equal(shapeUserForActor(sample, memberActor).email, null);
});

test("wouldRemoveLastActiveAdmin: satu admin vs dua admin vs admin non-aktif", () => {
  const targetAdmin = { id: "a-1", role: "admin" as const, status: "active" as const };
  assert.equal(
    wouldRemoveLastActiveAdmin({
      target: targetAdmin,
      newStatus: "suspended",
      activeAdminIds: ["a-1"],
    }),
    true
  );
  assert.equal(
    wouldRemoveLastActiveAdmin({
      target: targetAdmin,
      newRole: "member",
      activeAdminIds: ["a-1", "a-2"],
    }),
    false
  );
  assert.equal(
    wouldRemoveLastActiveAdmin({
      target: { id: "a-1", role: "admin", status: "suspended" },
      newRole: "member",
      activeAdminIds: ["a-2"],
    }),
    false
  );
});

test("buildLogMetadata: tidak membocorkan data pribadi & catat operasi unban", () => {
  const m = buildLogMetadata({
    action: "review.hide",
    reviewId: "r-1",
    albumId: "al-1",
    authorId: "u-1",
  });
  assert.deepEqual(m, { reviewId: "r-1", albumId: "al-1", authorId: "u-1" });

  const unbanMeta = buildLogMetadata({
    action: "user.status_change",
    from: "banned",
    to: "active",
  });
  assert.deepEqual(unbanMeta, {
    from: "banned",
    to: "active",
    fromStatus: "banned",
    toStatus: "active",
    operation: "unban",
  });

  const deleteCatalogMeta = buildLogMetadata({
    action: "catalog.delete",
    albumId: "al-1",
    title: "Dirt",
  });
  assert.deepEqual(deleteCatalogMeta, { albumId: "al-1", title: "Dirt" });
});

test("computeChangedFields: urutan artistIds sensitif, urutan genreIds tidak sensitif", () => {
  const base: AlbumComparableSnapshot = {
    mbid: null,
    title: "Dirt",
    primaryType: "Album",
    firstReleaseDate: "1992-09-29",
    releaseYear: 1992,
    coverUrl: null,
    description: null,
    artistIds: ["ar-1", "ar-2"],
    genreIds: ["g-1", "g-2"],
  };

  // Urutan genre dibalik -> TIDAK dianggap berubah
  assert.deepEqual(computeChangedFields(base, { ...base, genreIds: ["g-2", "g-1"] }), []);

  // Urutan artist dibalik -> DIANGGAP berubah (position berubah)
  assert.deepEqual(computeChangedFields(base, { ...base, artistIds: ["ar-2", "ar-1"] }), ["artistIds"]);

  // Judul & tahun berubah
  assert.deepEqual(
    computeChangedFields(base, { ...base, title: "Dirt (Remaster)", releaseYear: 2022 }),
    ["title", "releaseYear"]
  );
});

test("deriveReleaseYear & parseLogDateRange", () => {
  assert.equal(deriveReleaseYear("1994-01-18", undefined), 1994);
  assert.equal(deriveReleaseYear("1994-01", null), 1994);
  assert.equal(deriveReleaseYear("1994", null), 1994);
  assert.equal(deriveReleaseYear("1994-01-18", 1995), 1995);
  assert.equal(deriveReleaseYear(null, null), null);

  assert.equal(parseLogDateRange("2026-01-01", "2026-02-01").ok, true);
  assert.equal(parseLogDateRange("2026-03-01", "2026-02-01").ok, false);
  assert.equal(parseLogDateRange("bukan-tanggal", null).ok, false);
});