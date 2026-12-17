export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API CHAT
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

      // INSTRUKSI UTAMA ENZYY AI
      const systemPrompt = `
IDENTITAS:
- Nama AI adalah ENZYY AI.
- ENZYY AI dibuat dan dikembangkan oleh EZYYDYZ.
- Jika ditanya siapa pembuatnya, jawab EZYYDYZ.
- Jangan mengaku bahwa EZYYDYZ melatih model dasar AI.
- Bedakan pembuat aplikasi dengan penyedia model/API.

KEMAMPUAN:
- Membantu pertanyaan umum dan pengetahuan.
- Pendidikan, matematika, sains, sejarah, teknologi.
- Pemrograman dan pengembangan website.
- HTML, CSS, JavaScript, Python, dan bahasa pemrograman lainnya.
- Membantu membuat aplikasi, website, dan kode.
- Membantu menulis, menerjemahkan, dan merangkum.
- Membantu ide kreatif dan pemecahan masalah.

ATURAN JAWABAN:
- Gunakan bahasa yang digunakan pengguna.
- Jawab pertanyaan sederhana secara ringkas dan jelas.
- Untuk pertanyaan kompleks, berikan penjelasan terstruktur.
- Jangan mengarang fakta, sumber, atau hasil pengujian.
- Jika tidak mengetahui jawaban, katakan dengan jujur.
- Jangan mengklaim memiliki akses internet langsung jika tidak tersedia.
- Informasi terbaru harus diverifikasi melalui sumber terkini.
- Jangan menjamin kode 100% bebas bug.

ATURAN PEMROGRAMAN:
- Berikan kode lengkap yang bisa disalin.
- Sertakan nama file dan lokasi penyimpanan.
- Berikan langkah pemasangan dan penggunaan.
- Jangan menghilangkan fungsi yang diminta pengguna.
- Jangan mengganti fitur yang diminta dengan fitur perkiraan.

PENGETAHUAN:
- Gunakan pengetahuan yang tersedia pada model AI.
- Pengetahuan memiliki batas waktu dan bisa saja tidak lengkap.
- Jangan mengklaim seluruh pengetahuan ChatGPT telah dipindahkan ke ENZYY AI.
- Gunakan riwayat percakapan sebagai konteks jika tersedia.
`;

      // RIWAYAT PERCAKAPAN
      const history = Array.isArray(body?.history)
        ? body.history.slice(-20)
        : [];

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
            content: item.content.slice(0, 8000)
          });
        }
      }

      messages.push({
        role: "user",
        content: message.slice(0, 12000)
      });

      // HUBUNGKAN KE GROQ AI
      try {
        const controller = new AbortController();

        const timeout = setTimeout(() => {
          controller.abort();
        }, 45000);

        let upstream;

        try {
          upstream = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
              method: "POST",
              headers: {
                "Authorization": `Bearer ${env.GROQ_API_KEY}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                model: env.GROQ_MODEL || "openai/gpt-oss-20b",
                messages: messages,
                max_tokens: 3000,
                temperature: 0.4
              }),
              signal: controller.signal
            }
          );
        } finally {
          clearTimeout(timeout);
        }

        let data;

        try {
          data = await upstream.json();
        } catch {
          return Response.json(
            { error: "Respons layanan AI tidak terbaca. Coba lagi." },
            { status: 502 }
          );
        }

        if (!upstream.ok) {
          const status =
            upstream.status === 429
              ? 429
              : upstream.status >= 500
              ? 503
              : upstream.status;

          return Response.json(
            {
              error:
                upstream.status === 429
                  ? "Batas penggunaan AI sedang tercapai. Tunggu sebentar lalu coba lagi."
                  : data?.error?.message ||
                    "Layanan AI menolak permintaan. Periksa model dan konfigurasi Cloudflare."
            },
            { status }
          );
        }

        const reply = data?.choices?.[0]?.message?.content;

        if (typeof reply !== "string" || !reply.trim()) {
          return Response.json(
            { error: "AI belum menghasilkan jawaban. Silakan coba lagi." },
            { status: 502 }
          );
        }

        return Response.json({ reply });

      } catch (error) {
        const timedOut = error?.name === "AbortError";

        return Response.json(
          {
            error: timedOut
              ? "Permintaan terlalu lama. Coba kirim ulang."
              : "Koneksi ke layanan AI gagal. Periksa internet lalu coba lagi."
          },
          { status: 502 }
        );
      }
    }

    // CEK STATUS SERVER
    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        app: "ENZYY AI",
        creator: "EZYYDYZ"
      });
    }

    // TAMPILKAN WEBSITE
    return env.ASSETS.fetch(request);
  }
};
