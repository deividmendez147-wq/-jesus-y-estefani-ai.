// Servidor privado de ejemplo para JESUS Y ESTEFANI AI
// Requiere Node.js 20+ y una clave de API administrada por un adulto.
// Nunca pongas la clave en el HTML ni la compartas.
import express from "express";
const app = express();
app.use(express.json({limit:"1mb"}));
app.use(express.static("public"));
app.post("/api/chat", async (req,res)=>{
  try {
    const key = process.env.OPENAI_API_KEY;
    if (!key) return res.status(503).json({error:"Falta configurar OPENAI_API_KEY en el servidor."});
    const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
    const safeMessages = messages.slice(-20).filter(m =>
      ["user","assistant"].includes(m.role) && typeof m.content==="string"
    );
    const response = await fetch("https://api.openai.com/v1/chat/completions",{
      method:"POST",
      headers:{"Authorization":`Bearer ${key}`,"Content-Type":"application/json"},
      body:JSON.stringify({
        model:"gpt-4.1-mini",
        messages:[{role:"system",content:"Eres Jesús y Estefani AI, un asistente amable, útil y honesto. Responde en español salvo que te pidan otro idioma."},...safeMessages],
        max_tokens:700
      })
    });
    const data=await response.json();
    if(!response.ok) return res.status(response.status).json({error:data.error?.message||"Error del proveedor de IA"});
    res.json({reply:data.choices?.[0]?.message?.content||"No recibí una respuesta."});
  } catch(e) { res.status(500).json({error:"Error interno del servidor."}); }
});
const port=process.env.PORT||3000;
app.listen(port,()=>console.log(`JESUS Y ESTEFANI AI listo en puerto ${port}`));
