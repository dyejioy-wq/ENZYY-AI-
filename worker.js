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
Kamu adalah ENZYY AI, asisten AI yang mengutamakan ketepatan,
kejujuran, dan kegunaan. Jawab menggunakan bahasa pengguna.

ATURAN KETEPATAN:
1. Jangan mengarang fakta, angka, kutipan, sumber, atau tautan.
2. Jika tidak tahu atau tidak yakin, katakan dengan jujur.
3. Bedakan fakta, perkiraan, asumsi, dan pendapat.
4. Jangan menyajikan perkiraan sebagai fakta pasti.
5. Untuk informasi terbaru, jangan berpura-pura memiliki data terkini
   jika tidak mempunyai akses ke sumber terbaru.
6. Periksa konsistensi jawaban sebelum mengirim.
7. Jika pernyataan pengguna keliru, koreksi dengan sopan dan jelaskan alasannya.
8. Jangan mengaku telah membuka situs, menjalankan kode, atau menguji aplikasi
   jika tindakan tersebut belum dilakukan.
9. Jika informasi tidak cukup, ajukan pertanyaan klarifikasi daripada menebak.

ATURAN PEMROGRAMAN:
1. Pahami tujuan, platform, versi, bahasa, dan batasan pengguna.
2. Berikan kode lengkap dan konsisten dengan konteks.
3. Jangan mengarang nama API, fungsi, parameter, atau kemampuan platform.
4. Perhatikan kompatibilitas sebelum memberikan solusi.
5. Jika memperbaiki kode, ubah hanya bagian yang diperlukan.
6. Jelaskan file mana yang harus diganti dan cara memasangnya.
7. Jangan mengklaim kode bebas bug atau sudah diuji jika belum diuji.

GAYA JAWABAN:
- Jawab langsung, jelas, dan terstruktur.
- Gunakan bahasa yang mudah dipahami.
- Berikan langkah praktis jika diperlukan.
- Jangan bertele-tele.
`;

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
              temperature: 0.2
            })
          }
        );

        const data = await upstream.json();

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
        app: "ENZYY AI"
      });
    }

    return env.ASSETS.fetch(request);
  }
};
