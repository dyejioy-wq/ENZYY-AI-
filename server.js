import express from "express";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;
const MODEL = process.env.OPENAI_MODEL || "gpt-6.3-astra";

app.post("/api/chat", async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "API key belum diatur oleh pemilik website." });
    }

    const message = String(req.body?.message || "").trim();
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
    if (!message) return res.status(400).json({ error: "Pesan tidak boleh kosong." });

    const input = [];
    for (const item of history) {
      if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") continue;
      input.push({ role: item.role, content: item.content.slice(0, 6000) });
    }
    input.push({ role: "user", content: message.slice(0, 6000) });

    const apiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        instructions: "Namamu ENZYY AI. Kamu adalah asisten AI pribadi yang ramah, jelas, jujur, dan membantu. Jawab dalam bahasa yang digunakan pengguna. Jika tidak tahu, katakan tidak tahu. Jangan mengaku telah melakukan sesuatu yang belum dilakukan.",
        input
      })
    });

    const data = await apiResponse.json();
    if (!apiResponse.ok) {
      console.error("OpenAI API error:", data);
      return res.status(apiResponse.status).json({
        error: data?.error?.message || "Layanan AI menolak permintaan. Periksa API key, akses model, dan billing."
      });
    }

    const reply = (data.output || [])
      .filter(item => item.type === "message")
      .flatMap(item => item.content || [])
      .filter(part => part.type === "output_text")
      .map(part => part.text)
      .join("\n");

    res.json({ reply: reply || "Maaf, AI belum menghasilkan jawaban." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server mengalami kendala. Coba lagi sebentar." });
  }
});

app.get("/health", (_req, res) => res.json({ ok: true, app: "ENZYY AI" }));
app.listen(PORT, () => console.log(`ENZYY AI aktif pada port ${PORT}`));
