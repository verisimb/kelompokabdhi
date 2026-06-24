# SPK WASPAS — Sistem Pendukung Keputusan Kenaikan Jabatan

Aplikasi web Sistem Pendukung Keputusan (SPK) menggunakan metode **WASPAS** (Weighted Aggregated Sum Product Assessment) untuk menentukan ranking karyawan layak naik jabatan.

## 🌐 Live Demo

| Layanan | URL |
|---|---|
| **Frontend** | https://rankingku.yaelahver.dev |
| **Backend API** | https://apirankingku.yaelahver.dev |

---

## 🗂️ Struktur Monorepo

```
KelompokAbdhi/
├── spk-frontend/       # React + Vite + TailwindCSS
│   ├── src/
│   │   ├── pages/      # Halaman utama (Login, Dashboard, Ranking, dll)
│   │   ├── components/ # Komponen reusable
│   │   ├── services/   # API layer (axios)
│   │   └── context/    # AuthContext (JWT)
│   ├── Dockerfile      # Multi-stage: Node build → Nginx serve
│   └── nginx.conf      # SPA routing + gzip + cache headers
│
├── spk-backend/        # Python Flask + SQLAlchemy
│   ├── app/
│   │   ├── routes/     # auth, employees, criteria, scores, waspas, weights
│   │   ├── models.py   # User, Employee, Criteria, Score, Waspas
│   │   └── config.py   # Konfigurasi via environment variables
│   ├── run.py          # Entry point Flask app
│   ├── Dockerfile      # Python slim + Gunicorn
│   └── requirements.txt
│
└── README.md
```

---

## 🧱 Tech Stack

### Frontend
| Teknologi | Versi | Fungsi |
|---|---|---|
| React | 19 | UI framework |
| Vite | 8 | Build tool |
| TailwindCSS | 4 | Styling |
| React Router | 7 | Client-side routing |
| Axios | 1 | HTTP client ke API |
| Recharts | 3 | Visualisasi chart ranking |

### Backend
| Teknologi | Versi | Fungsi |
|---|---|---|
| Python | 3.11 | Runtime |
| Flask | 3.1 | Web framework |
| Flask-SQLAlchemy | 3.1 | ORM database |
| Flask-JWT-Extended | 4.7 | Autentikasi JWT |
| Flask-CORS | 5.0 | Cross-origin request |
| Gunicorn | 23 | Production WSGI server |
| Bcrypt | 4.2 | Password hashing |
| PostgreSQL | 16 | Database |
| psycopg2-binary | 2.9 | PostgreSQL adapter |

---

## 🚀 Deployment — Coolify (VPS)

Project ini di-deploy menggunakan **[Coolify](https://coolify.io)** (self-hosted PaaS) di VPS dengan IP `134.185.86.97`.

### Arsitektur Deploy

```
GitHub (verisimb/kelompokabdhi)
        │
        ▼
   Coolify (VPS)
        │
        ├── Traefik (Reverse Proxy + SSL Let's Encrypt)
        │       │
        │       ├── rankingku.yaelahver.dev ──────► Frontend Container (Nginx:80)
        │       └── apirankingku.yaelahver.dev ───► Backend Container (Gunicorn:5000)
        │
        └── PostgreSQL 16 Container (internal network)
```

### Langkah-Langkah Deployment

#### 1. Persiapan File Docker

File yang ditambahkan ke repository:

**`spk-backend/Dockerfile`** — Build image Flask dengan Gunicorn:
```dockerfile
FROM python:3.11-slim
WORKDIR /app
RUN apt-get update && apt-get install -y gcc libpq-dev
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "3", "--timeout", "120", "run:app"]
```

**`spk-frontend/Dockerfile`** — Multi-stage build React → Nginx:
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

**`spk-backend/requirements.txt`** — Dependency Python lengkap dengan bcrypt dan gunicorn.

**`spk-frontend/nginx.conf`** — Konfigurasi Nginx dengan SPA fallback, gzip, dan cache header.

#### 2. Setup Database PostgreSQL

Di Coolify dashboard:
- **Resources → New → Database → PostgreSQL 16**
- Coolify generate internal URL otomatis

#### 3. Deploy Backend (Flask)

Di Coolify:
- New Resource → Application → repo `verisimb/kelompokabdhi`
- **Base Directory**: `/spk-backend`
- Build Pack: `Dockerfile`
- Port: `5000`
- Domain: `apirankingku.yaelahver.dev`

Environment Variables:
```env
SECRET_KEY=3eea971f942ffe598e47be5f1acb4a77b7527ed173f305d3334c7b4aa41a7c28
JWT_SECRET_KEY=4d6f2be87c543419ff0472425bc11a0877fb58e348f64955b05c5704c911824a
DATABASE_URL=postgresql://postgres:<password>@<internal-host>:5432/postgres
```

> **Penting:** Prefix URL harus `postgresql://` (bukan `postgres://`) agar SQLAlchemy dapat membaca koneksi.

#### 4. Deploy Frontend (React)

Di Coolify:
- New Resource → Application → repo `verisimb/kelompokabdhi`
- **Base Directory**: `/spk-frontend`
- Build Pack: `Dockerfile`
- Port: `80`
- Domain: `rankingku.yaelahver.dev`

Environment Variables:
```env
VITE_API_URL=https://apirankingku.yaelahver.dev/api
```

> **Penting:** `VITE_API_URL` harus diisi **sebelum build** karena Vite meng-embed environment variable pada saat proses `npm run build`. Jika diubah setelah build, frontend harus di-redeploy ulang.

#### 5. SSL (HTTPS)

Coolify menggunakan **Traefik + Let's Encrypt** untuk generate sertifikat SSL otomatis. SSL aktif selama:
- Domain sudah pointing (DNS A record) ke IP VPS
- App sudah di-deploy dan container berjalan

---

## 🔑 Akun Default

Tidak ada akun default. Akun pertama dibuat manual via API setelah deployment:

```bash
curl -X POST https://apirankingku.yaelahver.dev/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin",
    "email": "admin@spk.com",
    "password": "Admin123!",
    "role": "admin"
  }'
```

### Role yang Tersedia

| Role | Akses |
|---|---|
| `admin` | Full akses — manage user, kriteria, karyawan, skor, ranking |
| `manager` | Lihat ranking dan laporan |
| `hrd` | Input dan kelola skor karyawan |

---

## 🔌 API Endpoints

Base URL: `https://apirankingku.yaelahver.dev/api`

| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/auth/register` | Daftar user baru |
| POST | `/auth/login` | Login, return JWT token |
| GET | `/auth/me` | Info user aktif (JWT required) |
| GET | `/auth/users` | List semua user |
| GET | `/employees/` | List karyawan |
| POST | `/employees/` | Tambah karyawan |
| PUT | `/employees/:id` | Update karyawan |
| DELETE | `/employees/:id` | Hapus karyawan |
| GET | `/criteria/` | List kriteria |
| POST | `/criteria/` | Tambah kriteria |
| GET | `/scores/` | List semua skor |
| POST | `/scores/employee/:id` | Input skor karyawan |
| GET | `/waspas/calculate` | Hitung & ambil ranking WASPAS |

---

## ⚙️ Menjalankan Secara Lokal

### Backend

```bash
cd spk-backend

# Buat virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependency
pip install -r requirements.txt

# Buat file .env
cp .env.example .env
# Edit .env: isi SECRET_KEY, JWT_SECRET_KEY, DATABASE_URL

# Jalankan
python run.py
# → http://127.0.0.1:5000
```

### Frontend

```bash
cd spk-frontend

# Install dependency
npm install

# Buat file .env.local
echo "VITE_API_URL=http://127.0.0.1:5000/api" > .env.local

# Jalankan
npm run dev
# → http://localhost:5173
```

---

## 🛠️ Troubleshooting

| Masalah | Penyebab | Solusi |
|---|---|---|
| `Bad Gateway` | Container crash saat start | Cek container logs di Coolify |
| `DATABASE_URL = None` | Env var tidak tersimpan | Re-input env var di Coolify, redeploy |
| `Mixed Content` | Frontend HTTPS → Backend HTTP | Pastikan backend juga pakai HTTPS |
| Login gagal di frontend | `VITE_API_URL` belum di-set | Set env var, redeploy frontend |
| `Build step skipped` | Coolify pakai image cache | Trigger redeploy manual |
| `ModuleNotFoundError: bcrypt` | bcrypt tidak ada di requirements.txt | Sudah diperbaiki di commit `ed80815` |

---

## 👥 Tim Pengembang

Repository: [github.com/verisimb/kelompokabdhi](https://github.com/verisimb/kelompokabdhi)
