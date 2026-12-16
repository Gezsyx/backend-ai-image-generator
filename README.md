# Cloudflare AI Image Generator

Aplikasi AI Image Generator berbasis **Cloudflare Workers AI** menggunakan model **FLUX.2 Klein 9B**. Aplikasi memungkinkan pengguna menghasilkan gambar dari prompt teks maupun menggunakan beberapa gambar referensi.

## Tech Stack

| Bagian | Teknologi |
|---|---|
| Backend | NestJS, TypeScript |
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| HTTP Client | Axios |
| AI Model | FLUX.2 Klein 9B |
| AI Provider | Cloudflare Workers AI |
| API Documentation | Swagger |
| File Upload | Multer |

## Project Structure

```text
cloudflare-image-generator/
│
├── cloudflare-image-generator/          # Backend
│   ├── src/
│   │   ├── config/
│   │   │   └── configuration.ts
│   │   ├── image-generator/
│   │   │   ├── dto/
│   │   │   │   └── generate-image.dto.ts
│   │   │   ├── image-generator.controller.ts
│   │   │   ├── image-generator.service.ts
│   │   │   └── image-generator.module.ts
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── .env
│   └── package.json
│
├── cloudflare-image-generator-frontend/ # Frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env
│   └── package.json
│
└── cloudflare-worker/                   # Cloudflare Worker
    ├── src/
    │   └── index.js
    ├── wrangler.jsonc
    └── package.json
```

---

# 1. Backend Setup

Backend menggunakan NestJS sebagai REST API yang menghubungkan frontend dengan Cloudflare Workers AI.

### 1.1. Membuat Project

Pastikan Node.js dan npm sudah terinstal.

Buat project NestJS:

```bash
npm i -g @nestjs/cli
nest new cloudflare-image-generator
```

Masuk ke direktori backend:

```bash
cd cloudflare-image-generator
```

### 1.2. Install Dependencies

Install dependencies utama:

```bash
npm install @nestjs/config class-validator class-transformer axios multer
```

Install Swagger:

```bash
npm install @nestjs/swagger
```

Install tipe Multer:

```bash
npm install -D @types/multer
```

### 1.3. Konfigurasi Environment

Buat file `.env` di root backend:

```env
PORT=3000

FRONTEND_URL=http://localhost:5173

CLOUDFLARE_WORKER_URL=https://your-worker.your-subdomain.workers.dev/

CLOUDFLARE_WORKER_SECRET=your-worker-api-secret
```

Keterangan:

| Variable | Deskripsi |
|---|---|
| `PORT` | Port backend |
| `FRONTEND_URL` | URL frontend untuk konfigurasi CORS |
| `CLOUDFLARE_WORKER_URL` | URL Cloudflare Worker |
| `CLOUDFLARE_WORKER_SECRET` | Secret untuk autentikasi ke Worker |

**Penting:** `CLOUDFLARE_WORKER_SECRET` harus sama dengan secret `API_KEY` yang dikonfigurasi pada Cloudflare Worker.

Jangan mengunggah file `.env` ke repository publik.

### 1.4. Konfigurasi Main Application

Pastikan `src/main.ts` mengatur global prefix, CORS, validasi, dan Swagger.

Contoh konfigurasi:

```typescript
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Cloudflare AI Image Generator API')
    .setDescription('API for AI image generation')
    .setVersion('1.0')
    .addTag('Image Generator')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT || 3000);
}

bootstrap();
```

### 1.5. Konfigurasi App Module

Pastikan `ConfigModule` digunakan secara global.

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ImageGeneratorModule } from './image-generator/image-generator.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ImageGeneratorModule,
  ],
})
export class AppModule {}
```

### 1.6. Menjalankan Backend

Jalankan development server:

```bash
npm run start:dev
```

Backend berjalan pada:

```text
http://localhost:3000
```

Swagger API Documentation:

```text
http://localhost:3000/api/docs
```

---

# 2. Frontend Setup

Frontend menggunakan React, TypeScript, dan Vite untuk menyediakan antarmuka pengguna.

### 2.1. Membuat Project

Buat project React:

```bash
npm create vite@latest cloudflare-image-generator-frontend -- --template react-ts
```

Masuk ke direktori frontend:

```bash
cd cloudflare-image-generator-frontend
```

Install dependencies:

```bash
npm install
```

### 2.2. Install Dependencies

Install Axios, React Router, dan Lucide React:

```bash
npm install axios react-router-dom lucide-react
```

Install Tailwind CSS v4:

```bash
npm install tailwindcss @tailwindcss/vite
```

### 2.3. Konfigurasi Tailwind CSS

Edit `vite.config.ts`:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
});
```

Edit `src/index.css`:

```css
@import "tailwindcss";

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
  background: #0b0d12;
  color: #f5f5f5;
}
```

### 2.4. Konfigurasi Environment

Buat file `.env` di root frontend:

```env
VITE_API_URL=http://localhost:3000/api
```

Variable tersebut digunakan untuk menentukan alamat REST API backend.

### 2.5. Konfigurasi Axios

Buat file `src/services/api.ts`:

```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 180000,
});

export default api;
```

### 2.6. Menjalankan Frontend

Jalankan development server:

```bash
npm run dev
```

Frontend berjalan pada:

```text
http://localhost:5173
```

---

# 3. Cloudflare Worker Setup

Cloudflare Worker bertugas menghubungkan backend dengan model AI FLUX.2 Klein 9B melalui Cloudflare Workers AI.

### 3.1. Membuat Cloudflare Account

1. Buka https://dash.cloudflare.com/
2. Buat akun atau login.
3. Buka menu Workers & Pages.
4. Aktifkan akses Workers AI pada akun Cloudflare.

### 3.2. Membuat Worker

Install Wrangler CLI:

```bash
npm install -g wrangler
```

Login ke Cloudflare:

```bash
wrangler login
```

Buat Worker baru:

```bash
npm create cloudflare@latest cloudflare-worker
```

Pilih konfigurasi Worker berbasis JavaScript.

Masuk ke direktori Worker:

```bash
cd cloudflare-worker
```

### 3.3. Konfigurasi Workers AI Binding

Edit file `wrangler.jsonc` dan pastikan binding AI tersedia:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "cloudflare-image-generator",
  "main": "src/index.js",
  "compatibility_date": "2026-12-16",
  "ai": {
    "binding": "AI"
  }
}
```

Binding `AI` digunakan untuk menjalankan model Workers AI dari dalam Worker.

### 3.4. Konfigurasi API Secret

Buat secret untuk autentikasi request dari backend:

```bash
npx wrangler secret put API_KEY
```

Masukkan secret yang akan digunakan.

Gunakan nilai yang sama pada environment backend:

```env
CLOUDFLARE_WORKER_SECRET=your-worker-api-secret
```

Jangan menuliskan secret langsung di source code Worker.

### 3.5. Model AI

Aplikasi menggunakan model:

```text
@cf/black-forest-labs/flux-2-klein-9b
```

Model ini mendukung text-to-image dan image-to-image menggunakan gambar referensi.

### 3.6. Input Model

Worker menerima request dalam format `multipart/form-data`.

Field yang digunakan:

| Field | Deskripsi |
|---|---|
| `prompt` | Deskripsi gambar yang ingin dibuat |
| `width` | Lebar gambar |
| `height` | Tinggi gambar |
| `references_0` | Gambar referensi pertama |
| `references_1` | Gambar referensi kedua |
| `references_2` | Gambar referensi ketiga |
| `references_3` | Gambar referensi keempat |

Worker meneruskan gambar referensi ke model menggunakan field:

```text
input_image_0
input_image_1
input_image_2
input_image_3
```

Maksimal gambar referensi yang digunakan adalah 4 gambar.

**Catatan:** Setiap gambar referensi harus memiliki dimensi kurang dari 512 × 512 piksel. Ukuran file dan dimensi gambar merupakan dua batasan yang berbeda.

### 3.7. Deploy Worker

Jalankan:

```bash
npx wrangler deploy
```

Setelah deployment berhasil, Wrangler akan memberikan URL Worker, misalnya:

```text
https://cloudflare-image-generator.username.workers.dev
```

Masukkan URL tersebut ke `.env` backend:

```env
CLOUDFLARE_WORKER_URL=https://cloudflare-image-generator.username.workers.dev/
```

Dokumentasi resmi:

- [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/)
- [FLUX.2 Klein 9B Model](https://developers.cloudflare.com/workers-ai/models/flux-2-klein-9b/)

---

# 4. API Endpoint

Backend menyediakan endpoint berikut:

| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/api/image-generator/generate` | Generate gambar AI |

### Generate Image

Endpoint:

```text
POST /api/image-generator/generate
```

Content-Type:

```text
multipart/form-data
```

Contoh field request:

```text
prompt: A futuristic anime character
width: 1024
height: 1024
references: reference-1.png
references: reference-2.png
```

Response berhasil:

```text
Content-Type: image/png
```

Backend mengembalikan gambar dalam bentuk binary PNG.

---

# 5. Menjalankan Seluruh Aplikasi

Pastikan Cloudflare Worker sudah di-deploy dan environment sudah dikonfigurasi.

Jalankan setiap bagian menggunakan terminal terpisah.

**Terminal 1 — Backend**

```bash
cd cloudflare-image-generator
npm run start:dev
```

**Terminal 2 — Frontend**

```bash
cd cloudflare-image-generator-frontend
npm run dev
```

**Cloudflare Worker**

Worker berjalan di Cloudflare setelah deployment. Untuk menjalankan secara lokal, gunakan:

```bash
npx wrangler dev
```

Buka aplikasi melalui browser:

```text
http://localhost:5173
```

---

# 6. Alur Kerja Aplikasi

```text
User
  |
  v
React Frontend
  |
  | Prompt + Dimensions + Reference Images
  v
NestJS Backend
  |
  | Multipart Form Data
  v
Cloudflare Worker
  |
  | Workers AI Binding
  v
FLUX.2 Klein 9B
  |
  | Generated Image (Base64)
  v
Cloudflare Worker
  |
  | PNG Binary
  v
NestJS Backend
  |
  | PNG Binary
  v
React Frontend
  |
  v
Image Preview & Download
```

### Fitur Utama

- Generate gambar menggunakan prompt teks.
- Mengatur dimensi gambar.
- Upload hingga 4 gambar referensi.
- Menghasilkan gambar berdasarkan referensi.
- Preview hasil generate.
- Generate ulang gambar menggunakan prompt baru.
- Download hasil gambar dalam format PNG.

---

# 7. Troubleshooting

| Masalah | Solusi |
|---|---|
| `401 Unauthorized` | Periksa kesamaan `API_KEY` Worker dan `CLOUDFLARE_WORKER_SECRET` backend. |
| `503 Service Unavailable` | Periksa URL Worker dan konfigurasi environment backend. |
| `413 Payload Too Large` | Periksa batas ukuran upload dan konfigurasi Multer. |
| `400 Bad Request` | Periksa prompt, dimensi, dan format gambar referensi. |
| Gambar referensi gagal diproses | Pastikan dimensi setiap gambar kurang dari 512 × 512 piksel. |
| CORS Error | Pastikan `FRONTEND_URL` sesuai dengan alamat frontend. |
| Frontend tidak terhubung ke backend | Periksa `VITE_API_URL` dan pastikan backend sedang berjalan. |

---

# 8. Security Notes

- Jangan menyimpan API secret Cloudflare di frontend.
- Jangan mengunggah file `.env` ke repository publik.
- Gunakan Cloudflare Worker Secret untuk menyimpan API key.
- Batasi jumlah dan ukuran file gambar yang diunggah.
- Validasi format file gambar pada backend dan Worker.
- Jangan mengekspos endpoint Worker tanpa autentikasi.
- Gunakan HTTPS untuk deployment production.

---

**Project:** Cloudflare AI Image Generator  
**AI Model:** FLUX.2 Klein 9B  
**Backend:** NestJS  
**Frontend:** React + Vite  
**AI Provider:** Cloudflare Workers AI
