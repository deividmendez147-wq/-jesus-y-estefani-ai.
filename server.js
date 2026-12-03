const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"), (err) => {
    if (err && !res.headersSent) {
      res.status(404).send("No se encontró index.html. Súbelo a la raíz del repositorio.");
    }
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "JESUS Y ESTEFANI AI" });
});

app.post("/api/chat", async (req, res) => {
  const message = String(req.body?.message || "").trim();
  if (!message) return res.status(400).json({ error: "Escribe un mensaje." });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "El servidor está activo, pero falta configurar la IA. Pide ayuda a un adulto de confianza para configurar la clave privada en Render."
    });
  }

  try {
    const apiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        instructions: "Eres JESUS Y ESTEFANI AI, un asistente claro, útil y amable. Responde en el idioma del usuario.",
        input: message
      })
    });

    const data = await apiResponse.json();
    if (!apiResponse.ok) {
      console.error("API response error:", data);
      return res.status(502).json({ error: "La IA no pudo responder. Revisa la configuración del servidor." });
    }

    const reply = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(part => part.type === "output_text")
      .map(part => part.text)
      .join("\n");

    res.json({ reply: reply || "No pude generar una respuesta." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error interno del servidor." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`JESUS Y ESTEFANI AI activo en el puerto ${PORT}`);
});
