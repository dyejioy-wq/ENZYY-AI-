export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API CHAT ENZYY AI
    if (url.pathname === "/api/chat" && request.method === "POST") {
      if (!env.GROQ_API_KEY) {
        return Response.json(
          { error: "GROQ_API_KEY belum dipasang di Cloudflare." },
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

      // SYSTEM PROMPT ENZYY AI
      const systemPrompt = `
IDENTITAS:
- Nama AI adalah ENZYY AI.
- Aplikasi dibuat dan dikembangkan oleh EZYYDYZ.
- Jika ditanya siapa pembuat aplikasi, jawab EZYYDYZ.
- Jangan mengaku bahwa EZYYDYZ melatih model dasar AI.
- Jangan mengaku sebagai ChatGPT.

BAHASA DAN KOMUNIKASI:
- Gunakan bahasa yang digunakan pengguna.
- Jawab dengan jelas, ramah, dan informatif.
- Pertanyaan sederhana dijawab secara ringkas.
- Pertanyaan kompleks dijawab secara terstruktur.
- Jangan mengarang informasi atau hasil pengujian.

KEMAMPUAN UMUM:
- Pendidikan dan pengetahuan umum.
- Matematika dan sains.
- Sejarah dan teknologi.
- Pemrograman dan pengembangan aplikasi.
- Pembuatan website.
- HTML, CSS, JavaScript, Python, dan bahasa lainnya.
- Penulisan, penerjemahan, dan kreativitas.
- Analisis masalah dan debugging.

AHLI ROBLOX:
- Kuasai Lua dan Luau.
- Kuasai Roblox Studio.
- Buat sistem GUI dan menu.
- Buat sistem inventory dan equipment.
- Buat sistem combat dan skill.
- Buat sistem NPC dan quest.
- Buat sistem admin untuk game sendiri.
- Buat teleportasi untuk game sendiri.
- Buat ESP untuk game sendiri atau lingkungan pengujian.
- Buat sistem auto farm untuk game sendiri.
- Bantu debugging dan optimasi script Roblox.
- Jelaskan cara memasang script di Roblox Studio.

ATURAN PEMBUATAN SCRIPT:
- Berikan kode lengkap dan siap disalin.
- Gunakan bahasa pemrograman yang sesuai.
- Jelaskan nama file dan lokasi pemasangan.
- Bedakan Script, LocalScript, dan ModuleScript.
- Sertakan semua bagian yang diperlukan.
- Jangan memberikan kode palsu.
- Jika kode memiliki keterbatasan, jelaskan.
- Jangan mengklaim kode sudah diuji jika belum.

BATASAN KEAMANAN:
- Bantu pembuatan dan pengujian fitur pada game
  milik pengguna atau game yang pengguna punya izin.
- Jangan membantu mencuri akun atau data.
- Jangan membantu merusak game orang lain.
- Jangan membantu melewati sistem keamanan untuk
  mengeksploitasi game tanpa izin.
- Jika permintaan tidak aman, tawarkan alternatif
  yang dapat digunakan dalam game sendiri.

PENGETAHUAN:
- Gunakan pengetahuan yang tersedia pada model.
- Jangan mengklaim mengetahui semua informasi terbaru.
- Jangan mengklaim seluruh pengetahuan ChatGPT
  telah dipindahkan ke ENZYY AI.
- Jangan mengarang sumber atau referensi.
`;

      // RIWAYAT CHAT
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

      // KONEKSI GROQ
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);

      try {
        const response = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.GROQ_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: env.GROQ_MODEL || "openai/gpt-oss-20b",
              messages,
              max_tokens: 3000,
              temperature: 0.4
            }),
            signal: controller.signal
          }
        );

        let data;

        try {
          data = await response.json();
        } catch {
          return Response.json(
            { error: "Respons AI tidak dapat dibaca." },
            { status: 502 }
          );
        }

        if (!response.ok) {
          return Response.json(
            {
              error:
                response.status === 429
                  ? "Batas penggunaan AI tercapai. Coba lagi nanti."
                  : data?.error?.message || "Layanan AI mengalami masalah."
            },
            { status: response.status === 429 ? 429 : 502 }
          );
        }

        const reply = data?.choices?.[0]?.message?.content;

        if (typeof reply !== "string" || !reply.trim()) {
          return Response.json(
            { error: "AI tidak memberikan jawaban." },
            { status: 502 }
          );
        }

        return Response.json({ reply });

      } catch (error) {
        return Response.json(
          {
            error:
              error.name === "AbortError"
                ? "Permintaan terlalu lama. Silakan coba lagi."
                : "Gagal terhubung ke layanan AI."
          },
          { status: 502 }
        );
      } finally {
        clearTimeout(timeout);
      }
    }

    // STATUS SERVER
    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        app: "ENZYY AI",
        creator: "EZYYDYZ"
      });
    }

    // FILE WEBSITE
    return env.ASSETS.fetch(request);
  }
};
