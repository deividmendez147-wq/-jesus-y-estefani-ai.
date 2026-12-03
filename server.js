
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "JESUS Y ESTEFANI AI" });
});

app.post("/api/chat", async (req, res) => {
  const message = String(req.body?.message || "").trim();

  if (!message) {
    return res.status(400).json({ error: "Escribe un mensaje." });
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(503).json({
      error: "Falta configurar GROQ_API_KEY en Render."
    });
  }

  try {
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: [
            {
              role: "system",
              content: "Eres JESUS Y ESTEFANI AI, un asistente amable, divertido y útil. Responde en español cuando el usuario escriba en español."
            },
            {
              role: "user",
              content: message
            }
          ],
          max_completion_tokens: 700
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API error:", {
        status: response.status,
        message: data?.error?.message
      });

      return res.status(502).json({
        error: "Groq no pudo responder. Revisa los Logs de Render."
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    return res.json({
      reply: reply || "No pude generar una respuesta."
    });

  } catch (error) {
    console.error("Error:", error.message);

    return res.status(500).json({
      error: "Error interno del servidor."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`JESUS Y ESTEFANI AI activo en el puerto ${PORT}`);
});
