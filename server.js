
const express = require("express");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));

// Memoria temporal de conversaciones
const conversations = new Map();
const MAX_MESSAGES = 12;
const MAX_CONVERSATIONS = 500;

function getConversationId(req, res) {
  const cookie = req.headers.cookie || "";
  const match = cookie.match(/(?:^|;\s*)jesus_estefani_session=([a-f0-9-]+)/i);

  if (match) return match[1];

  const id = crypto.randomUUID();

  res.setHeader(
    "Set-Cookie",
    `jesus_estefani_session=${id}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`
  );

  return id;
}

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"), (err) => {
    if (err && !res.headersSent) {
      res.status(404).send("No se encontró index.html.");
    }
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "JESUS Y ESTEFANI AI" });
});

app.post("/api/chat", async (req, res) => {
  const message = String(req.body?.message || "").trim();

  if (!message) {
    return res.status(400).json({
      error: "Escribe un mensaje."
    });
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(503).json({
      error: "Falta configurar GROQ_API_KEY en Render."
    });
  }

  const conversationId = getConversationId(req, res);
  const history = conversations.get(conversationId) || [];

  const messages = [
    {
      role: "system",
      content: "Tu nombre es JESUS Y ESTEFANI AI. Eres alegre, ingenioso, creativo, paciente y directo. Hablas en español mexicano natural cuando el usuario habla español. Usas humor ligero y algunos emojis. Explicas paso a paso con respuestas claras y breves. Nunca humillas al usuario. Recuerda el contexto usando los mensajes anteriores. Si no sabes algo, dilo con honestidad."
    },
    ...history,
    {
      role: "user",
      content: message
    }
  ];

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
          messages,
          max_completion_tokens: 700
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API error:", {
        status: response.status,
        message: data?.error?.message || "Error desconocido"
      });

      return res.status(502).json({
        error: "Groq no pudo responder. Revisa los Logs de Render."
      });
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      return res.status(502).json({
        error: "La IA no devolvió una respuesta."
      });
    }

    const updatedHistory = [
      ...history,
      { role: "user", content: message },
      { role: "assistant", content: reply }
    ].slice(-MAX_MESSAGES);

    if (
      conversations.size >= MAX_CONVERSATIONS &&
      !conversations.has(conversationId)
    ) {
      const oldestId = conversations.keys().next().value;
      if (oldestId) conversations.delete(oldestId);
    }

    conversations.set(conversationId, updatedHistory);

    return res.json({ reply });

  } catch (error) {
    console.error("Error de conexión:", error.message);

    return res.status(500).json({
      error: "Error interno al conectar con Groq."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`JESUS Y ESTEFANI AI activo en el puerto ${PORT}`);
});
