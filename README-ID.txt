ENZYY AI - WEBSITE HOSTING (TANPA TERMUX)

Isi proyek:
- public/index.html : desain dan antarmuka chat ENZYY AI
- server.js         : backend yang menghubungkan chat ke OpenAI API
- package.json      : dependensi dan perintah start
- .env.example      : contoh konfigurasi (jangan masukkan API key ke HTML)

PENTING:
Website AI yang benar-benar menjawab memerlukan backend. Jangan taruh API key di HTML/JavaScript browser karena pengunjung dapat melihat dan mencurinya.
API OpenAI ditagih terpisah dari langganan ChatGPT. Pastikan akun API memiliki billing/kredit dan model yang dipilih tersedia.

CARA DEPLOY TANPA TERMUX:
1. Buat API key di https://platform.openai.com/api-keys
2. Buat repositori GitHub baru, lalu upload seluruh isi folder proyek ini.
3. Buat akun di layanan hosting Node.js seperti Render atau Railway dan hubungkan repositori GitHub.
4. Atur Build Command: npm install
5. Atur Start Command: npm start
6. Di bagian Environment Variables hosting, tambahkan:
   OPENAI_API_KEY = API key milikmu
   OPENAI_MODEL = gpt-6.3-astra
7. Deploy. Setelah selesai, hosting memberikan alamat website HTTPS untuk dibuka di Chrome.

JANGAN:
- Jangan menaruh API key di public/index.html.
- Jangan mengunggah file .env ke GitHub.
- Jangan membagikan API key kepada siapa pun.

Catatan: Ini bukan AI model yang dilatih sendiri; ini website ENZYY AI dengan backend yang mengakses model melalui OpenAI API.
