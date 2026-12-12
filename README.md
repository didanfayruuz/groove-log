# GrooveLog — Music Album Catalog, Reviews, Library & Community

**GrooveLog** adalah platform web katalog album musik, pencatatan koleksi fisik/digital (*Vinyl, CD, Cassette, Digital*) & *wishlist*, ulasan berbintang setengah langkah (`0.5–5.0`), serta jejaring komunitas pengoleksi musik (bukan layanan *streaming* audio).

Proyek ini dikembangkan sebagai Tugas Akhir / UAS **Praktikum Pemrograman Web** oleh **Kelompok 5**:

| Anggota | Peran |
| :--- | :--- |
| **Didan** | Backend Engineering, Database Architecture (Drizzle + PostgreSQL), External Provider Sync (MusicBrainz, Cover Art Archive, TheAudioDB), Security & Deployment |
| **Khaiza** | Frontend Engineering — Foundation, Explore/Landing, Music Catalog, Album Detail, Reviews & Community |
| **Navla** | Frontend Engineering — Authentication, User Profile, My Library (Collection & Wishlist) & Admin Portal |
| **Jian & Ari** | UI/UX Design & Prototyping (Figma Design System — User POV & Admin POV) |

---

## Arsitektur & Tech Stack

- **Monorepo:** `frontend/` dan `backend/`
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query v5, Lucide Icons, Sonner
- **Backend:** Node.js 22 LTS, Express 5, TypeScript (`CommonJS`), Drizzle ORM, Zod v4, Helmet, `express-rate-limit`, Cookie-based JWT (`httpOnly`)
- **Database:** PostgreSQL 16 (Docker lokal `groovelog-db` & **Neon Serverless PostgreSQL** di produksi)
- **Integrasi Eksternal:** MusicBrainz REST API v2, Cover Art Archive, dan TheAudioDB V1 (dilengkapi database caching & lazy release enrichment)

---

## Menjalankan Proyek Secara Lokal (Quick Start)

### Prasyarat
- **Node.js** `>= 20.19` (direkomendasikan Node `22 LTS` atau `24`)
- **Docker Desktop** (untuk menjalankan PostgreSQL 16 lokal)

### 1. Nyalakan Database PostgreSQL Lokal
Dari **root repository** (`groove-log/`):
```bash
docker compose up -d
```

### 2. Konfigurasi & Jalankan Backend (`http://localhost:4000`)
```bash
cd backend
cp .env.example .env
```
Sesuaikan nilai `JWT_SECRET`, `MB_USER_AGENT` (isi email kontak tim), `SEED_ADMIN_PASSWORD`, dan `SEED_MEMBER_PASSWORD` di dalam `backend/.env`, lalu jalankan:
```bash
npm install
npm run db:migrate
npm run seed
npm run dev
```
Cek kesehatan server di `http://localhost:4000/api/health` (`{"ok":true}`) dan `http://localhost:4000/api/health/ready` (`{"ok":true,"db":"up"}`).

### 3. Konfigurasi & Jalankan Frontend (`http://localhost:5173`)
Buka terminal baru dari **root repository**:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## Variabel Lingkungan (`backend/.env`)

| Variabel | Wajib? | Contoh Lokal | Keterangan Produksi |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Ya | `development` | Set `production` di Railway / Render |
| `PORT` | Tidak | `4000` | Diisi otomatis oleh Railway / Render |
| `DATABASE_URL` | Ya | `postgresql://groovelog:groovelog_dev@localhost:5432/groovelog` | Gunakan **Pooled** connection string dari Neon (`-pooler` + `?sslmode=require`) |
| `DATABASE_URL_DIRECT` | Tidak | *(kosong)* | Gunakan **Direct** connection string Neon khusus saat menjalankan `npm run db:migrate` |
| `JWT_SECRET` | Ya | min. 16 karakter | **Wajib >= 32 karakter acak baru** di `production` |
| `CORS_ORIGIN` | Ya | `http://localhost:5173` | Domain HTTPS frontend tanpa `/` di akhir (bisa dipisah koma), mis. `https://groovelog.vercel.app` |
| `TRUST_PROXY` | Tidak | `0` (default dev) | Default `1` di `production` (angka hop eksplisit, jangan `true`) |
| `COOKIE_SAME_SITE` | Tidak | `lax` (default dev) | Set **`lax`** bila memakai Proxy `/api` di Vercel/Netlify (disarankan), atau `none` bila direct cross-origin |
| `MB_USER_AGENT` | Ya | `GrooveLog/1.0 (email@domain.com)` | Identitas resmi aplikasi sesuai kebijakan MusicBrainz |
| `TADB_API_KEY` | Tidak | `123` | Kunci publik V1 TheAudioDB |

---

## Daftar Script Penting (`backend/`)

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan dengan hot-reload (`tsx watch`) |
| `npm run build` | Mengompilasi TypeScript produksi ke `dist/` (tanpa file `*.test.ts`) |
| `npm start` | Menjalankan hasil build produksi (`node dist/server.js`) |
| `npm test` | Menjalankan seluruh unit test murni (`tsx --test`) |
| `npm run db:generate` | Menghasilkan file migrasi SQL Drizzle baru di `backend/drizzle/` |
| `npm run db:migrate` | Menerapkan migrasi SQL ke database (`DATABASE_URL_DIRECT` / `DATABASE_URL`) |
| `npm run db:studio` | Membuka antarmuka visual Drizzle Studio |
| `npm run seed` | Mengisi akun demo lokal (`admin`, `rina`, `budi`) — **otomatis ditolak di production** |
| `npm run bootstrap:admin` | Membuat/memperbarui 1 akun admin awal secara aman & idempoten di database produksi Neon |

---

## Ringkasan Modul REST API (`/api`)

- **Health:** `GET /api/health`, `GET /api/health/ready`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Home / Landing:** `GET /api/home` (`todaysHits`, `featured`, `topRatedThisMonth`, `recentReviews`)
- **Catalog & Releases:** `GET /api/albums`, `GET /api/albums/:id` (termasuk `tracklist`, `releases`, `formats`, & `ratingBreakdown`), `GET /api/genres`
- **Reviews:** `GET /api/albums/:albumId/reviews`, `GET /api/albums/:albumId/reviews/mine`, `POST /api/albums/:albumId/reviews`, `PATCH /api/reviews/:id`, `DELETE /api/reviews/:id`, `GET /api/me/reviews`, `GET /api/users/:username/reviews`
- **My Library:** `GET/POST/PATCH/DELETE /api/me/collection`, `GET/POST/DELETE /api/me/wishlist`, `GET /api/albums/:albumId/my-library`
- **Profile:** `GET /api/users/search`, `GET /api/users/:username`, `GET /api/users/:username/collection`, `PATCH /api/me/profile` (termasuk pengelolaan `avatarUrl` teks tervalidasi)
- **Community (P1):** `POST/DELETE /api/users/:username/follow`, `GET /api/users/:username/followers`, `GET /api/users/:username/following`, `POST/DELETE /api/reviews/:id/like`, `GET/POST /api/reviews/:id/comments`, `DELETE /api/comments/:id`, `POST /api/reviews/:id/report`, `GET /api/community/feed` (cursor pagination), `GET /api/community/top-curators`
- **Admin & Moderation:** `GET /api/admin/me`, `GET /api/admin/stats`, `/api/admin/users/*`, `/api/admin/reviews/*`, `/api/admin/reports/*`, `/api/admin/albums/*`, `/api/admin/artists`, `/api/admin/genres`, `GET /api/admin/logs`

---

## Build Docker & Deployment Produksi

1. **Database:** Neon PostgreSQL (`ap-southeast-1` Singapore). Jalankan `npm run db:migrate` menggunakan `DATABASE_URL_DIRECT`, lalu buat akun admin pertama via `npm run bootstrap:admin`.
2. **Backend Container:** Multi-stage non-root `backend/Dockerfile` (`node:22-alpine`), siap di-deploy ke **Railway** atau **Render** (root directory: `backend`, healthcheck: `/api/health`).
3. **Frontend SPA:** Deploy folder `frontend/` ke **Vercel** (`vercel.json`) atau **Netlify** (`netlify.toml`) dengan rewrite proxy `/api/*` ke domain backend (`VITE_API_URL=/api` + `COOKIE_SAME_SITE=lax`) agar cookie autentikasi bekerja sebagai *first-party cookie* di semua browser.

---

## Aturan Alur Kerja Git Kelompok 5

- Satu branch per fitur/modul dari `dev`, ajukan melalui **Pull Request** dengan minimal 1 reviewer.
- **Dilarang** melakukan commit file `.env`, kredensial database, atau folder `dist/` / `node_modules/`.
- **Dilarang** menggunakan `drizzle-kit push` atau mengedit file migrasi lama di `backend/drizzle/`; selalu gunakan `npm run db:generate` diikuti `npm run db:migrate`.