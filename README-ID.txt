ENZYY AI - Cloudflare Workers

Isi proyek:
- worker.js: backend Cloudflare Worker yang memanggil Groq tanpa membuka API key ke browser.
- wrangler.jsonc: konfigurasi Worker dan folder aset statis.
- public/index.html: tampilan chat ENZYY AI.

Deploy dari GitHub:
1. Upload semua isi folder ini ke root repository ENZYY-AI. Pastikan worker.js dan wrangler.jsonc berada di root, dan index.html berada di public/.
2. Di Cloudflare, hubungkan repository tersebut.
3. Build command boleh dikosongkan.
4. Deploy command: npx wrangler deploy
5. Setelah deployment berhasil, buka Worker > Settings > Variables and Secrets.
6. Tambahkan secret bernama GROQ_API_KEY, isi dengan API key Groq. Jangan masukkan API key ke file atau chat.
7. Tambahkan variable bernama GROQ_MODEL dengan nilai openai/gpt-oss-20b jika diperlukan.
8. Redeploy jika dashboard memintanya.

Catatan: penggunaan Groq API memiliki batas dan ketentuan akun/model tersendiri; jangan anggap seluruh pemakaian selalu gratis.
