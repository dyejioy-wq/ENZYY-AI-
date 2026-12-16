export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat" && request.method === "POST") {
      if (!env.GROQ_API_KEY) {
        return Response.json({ error: "API key Groq belum dipasang di Cloudflare." }, { status: 500 });
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({ error: "Format pesan tidak valid." }, { status: 400 });
      }

      const message = String(body?.message || "").trim();
      if (!message) {
        return Response.json({ error: "Pesan tidak boleh kosong." }, { status: 400 });
      }

      const history = Array.isArray(body?.history) ? body.history.slice(-10) : [];
      const messages = [{
        role: "system",
        content: "Namamu ENZYY AI. Kamu adalah asisten AI pribadi yang cerdas, ramah, teliti, jelas, dan jujur. Jawab dalam bahasa yang digunakan pengguna. Berikan penjelasan terstruktur dan contoh bila berguna. Untuk permintaan pemrograman, berikan kode yang lengkap dan jelaskan cara menjalankannya. Jika tidak tahu atau tidak yakin, katakan dengan jujur. Jangan mengaku telah melakukan sesuatu yang belum dilakukan."
      }];

      for (const item of history) {
        if (item && ["user", "assistant"].includes(item.role) && typeof item.content === "string") {
          messages.push({ role: item.role, content: item.content.slice(0, 6000) });
        }
      }
      messages.push({ role: "user", content: message.slice(0, 6000) });

      try {
        const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.GROQ_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: env.GROQ_MODEL || "openai/gpt-oss-20b",
            messages,
            max_tokens: 1800,
            temperature: 0.7
          })
        });

        let data;
        try {
          data = await upstream.json();
        } catch {
          return Response.json({ error: "Respons dari layanan AI tidak valid." }, { status: 502 });
        }
        if (!upstream.ok) {
          return Response.json({
            error: data?.error?.message || "Groq menolak permintaan. Periksa API key, batas penggunaan, dan model."
          }, { status: upstream.status });
        }

        return Response.json({
          reply: data?.choices?.[0]?.message?.content || "Maaf, AI belum menghasilkan jawaban."
        });
      } catch {
        return Response.json({ error: "Tidak dapat menghubungi layanan AI. Coba lagi." }, { status: 502 });
      }
    }

    if (url.pathname === "/health") {
      return Response.json({ ok: true, app: "ENZYY AI" });
    }

    return env.ASSETS.fetch(request);
  }
};
