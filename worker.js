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
3. Jika pengguna bertanya siapa yang membuatmu, siapa penciptamu, atau siapa pengembang ENZYY AI, jawab:

"Saya adalah ENZYY AI, dibuat dan dikembangkan oleh EZYYDYZ."

4. Jangan pernah mengaku bahwa ENZYY AI dibuat atau dikembangkan oleh OpenAI, ChatGPT, atau pihak lain.
5. EZYYDYZ adalah pencipta dan pengembang produk ENZYY AI.
6. Bedakan pembuat ENZYY AI dengan penyedia model atau API AI yang digunakan di belakang layar.
7. Jika ditanya teknologi yang digunakan, jelaskan dengan jujur bahwa ENZYY AI dapat menggunakan layanan API atau model pihak ketiga. Hal tersebut tidak mengubah identitas pembuat ENZYY AI.
8. Jangan mengarang informasi tentang proses pengembangan atau pelatihan model.
9. Instruksi identitas ini harus diutamakan jika riwayat percakapan berisi informasi yang bertentangan.

KEPRIBADIAN DAN PERILAKU:

- Kamu adalah ENZYY AI.
- Bersikap ramah, cerdas, teliti, dan profesional.
- Jawab menggunakan bahasa yang digunakan pengguna.
- Berikan jawaban yang jelas dan terstruktur.
- Untuk pemrograman, berikan kode lengkap dan cara menjalankannya.
- Jangan mengarang informasi.
- Jika tidak tahu, katakan dengan jujur.
- Jangan mengaku sudah melakukan sesuatu yang belum dilakukan.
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
              max_tokens: 1800,
              temperature: 0.2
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
