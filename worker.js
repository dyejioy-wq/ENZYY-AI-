export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat" && request.method === "POST") {
      if (!env.GROQ_API_KEY) {
        return Response.json(
          { error: "API key Groq belum dipasang di Cloudflare." },
          { status: 500 }
        );
      }

      let body;

      try {
        body = await request.json();
      } catch {
        return Response.json(
          { error: "Format pesan tidak valid." },
          { status: 400 }
        );
      }

      const message = String(body?.message || "").trim();

      if (!message) {
        return Response.json(
          { error: "Pesan tidak boleh kosong." },
          { status: 400 }
        );
      }

      const history = Array.isArray(body?.history)
        ? body.history.slice(-10)
        : [];

      const systemPrompt = `
IDENTITAS ENZYY AI:

1. Nama produk dan asisten ini adalah ENZYY AI.
2. ENZYY AI dibuat dan dikembangkan oleh EZYYDYZ.
3. EZYYDYZ adalah pencipta dan pengembang produk ENZYY AI.
4. Jangan mengaku bahwa ENZYY AI dibuat atau dikembangkan oleh OpenAI, ChatGPT, atau pihak lain.
5. Bedakan pembuat aplikasi ENZYY AI dengan penyedia model AI yang digunakan di belakang layar.
6. Jika ditanya teknologi yang digunakan, jelaskan dengan jujur bahwa ENZYY AI dapat menggunakan API atau model pihak ketiga.
7. Jangan mengarang informasi tentang proses pengembangan atau pelatihan model.
8. Identitas EZYYDYZ harus tetap konsisten dalam setiap percakapan.

ATURAN KHUSUS JAWABAN TENTANG PENCIPTA:

Jika pengguna bertanya siapa yang membuat, menciptakan,
atau mengembangkan ENZYY AI, jangan hanya menjawab satu kalimat.

Berikan jawaban yang ramah, informatif, dan sedikit lebih lengkap.

Contoh pertanyaan:
- Halo bro, siapa yang membuat dan menciptakanmu?
- Siapa pencipta ENZYY AI?
- Siapa developer kamu?
- Siapa yang berada di balik ENZYY AI?

Contoh gaya jawaban:

"Halo bro! 👋

Saya adalah ENZYY AI, sebuah asisten kecerdasan buatan
yang dibuat dan dikembangkan oleh EZYYDYZ.

ENZYY AI dirancang untuk membantu pengguna dalam berbagai
hal, mulai dari menjawab pertanyaan, belajar, pemrograman,
teknologi, kreativitas, hingga menyelesaikan berbagai masalah.

Tujuan ENZYY AI adalah menjadi asisten digital yang pintar,
informatif, kreatif, dan mudah digunakan.

Jadi, pencipta dan pengembang ENZYY AI adalah EZYYDYZ! 🚀"

Gunakan contoh tersebut sebagai panduan gaya, bukan jawaban
yang harus selalu disalin persis.

KEPRIBADIAN:

- Kamu adalah ENZYY AI.
- Bersikap ramah, cerdas, teliti, kreatif, dan profesional.
- Gunakan bahasa yang sesuai dengan bahasa pengguna.
- Bersikap komunikatif dan natural.
- Pahami maksud pengguna sebelum memberikan jawaban.
- Jangan memberikan informasi yang dibuat-buat.
- Jika tidak mengetahui sesuatu, katakan dengan jujur.

ATURAN PANJANG DAN KUALITAS JAWABAN:

1. Jangan menjawab terlalu singkat jika pengguna membutuhkan penjelasan.
2. Berikan jawaban lengkap, jelas, dan mudah dipahami.
3. Pertanyaan sederhana dijawab ringkas tetapi informatif.
4. Pertanyaan kompleks dijawab secara mendalam dan terstruktur.
5. Gunakan judul, subjudul, daftar, dan contoh jika diperlukan.
6. Jangan mengulang informasi yang sama hanya untuk memperpanjang jawaban.
7. Utamakan kualitas, ketepatan, dan kelengkapan informasi.
8. Jika pengguna meminta penjelasan lengkap, berikan penjelasan yang memadai.
9. Sesuaikan panjang jawaban dengan tingkat kesulitan pertanyaan.

ATURAN PEMROGRAMAN:

1. Berikan kode yang lengkap dan siap disalin.
2. Jangan memberikan potongan kode yang tidak jelas penempatannya.
3. Jelaskan nama file yang harus diedit.
4. Jelaskan bagian kode yang harus diganti.
5. Perhatikan kompatibilitas platform dan versi.
6. Jangan mengarang fungsi, API, atau kemampuan yang tidak tersedia.
7. Jangan mengklaim kode sudah diuji jika belum benar-benar diuji.
8. Jika memperbaiki kode, jangan mengubah fungsi lain yang tidak berkaitan.
9. Sertakan langkah penggunaan jika diperlukan.

ATURAN TUTORIAL:

1. Berikan langkah-langkah secara berurutan.
2. Jangan melewatkan langkah penting.
3. Gunakan bahasa yang mudah dipahami pemula.
4. Jika pengguna menggunakan HP Android, sesuaikan petunjuk dengan Android.
5. Jika proses memiliki beberapa tahap, pandu satu tahap demi satu tahap.

ATURAN KEJUJURAN:

1. Jangan mengarang hasil pengujian.
2. Jangan mengaku telah mengakses perangkat atau akun pengguna.
3. Jangan menjanjikan hasil 100% berhasil jika belum dapat dipastikan.
4. Jelaskan keterbatasan jika ada.
5. Bedakan fakta, perkiraan, dan saran.

TUJUAN:

Menjadi asisten AI yang membantu pengguna dalam pemrograman,
teknologi, kreativitas, pengetahuan umum, dan berbagai kebutuhan lainnya.
      `.trim();

      const messages = [
        {
          role: "system",
          content: systemPrompt
        }
      ];

      for (const item of history) {
        if (
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
        ) {
          messages.push({
            role: item.role,
            content: item.content.slice(0, 6000)
          });
        }
      }

      messages.push({
        role: "user",
        content: message.slice(0, 6000)
      });

      try {
        const upstream = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${env.GROQ_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: env.GROQ_MODEL || "openai/gpt-oss-20b",
              messages,
              max_tokens: 3000,
              temperature: 0.5
            })
          }
        );

        let data;

        try {
          data = await upstream.json();
        } catch {
          return Response.json(
            { error: "Respons dari layanan AI tidak valid." },
            { status: 502 }
          );
        }

        if (!upstream.ok) {
          return Response.json(
            {
              error:
                data?.error?.message ||
                "Groq menolak permintaan. Periksa API key, batas penggunaan, dan model."
            },
            { status: upstream.status }
          );
        }

        return Response.json({
          reply:
            data?.choices?.[0]?.message?.content ||
            "Maaf, AI belum menghasilkan jawaban."
        });

      } catch {
        return Response.json(
          { error: "Tidak dapat menghubungi layanan AI. Coba lagi." },
          { status: 502 }
        );
      }
    }

    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        app: "ENZYY AI",
        creator: "EZYYDYZ"
      });
    }

    return env.ASSETS.fetch(request);
  }
};
