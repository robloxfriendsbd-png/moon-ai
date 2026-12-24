
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "POST method required"
    });
  }

  try {
    const {
      message,
      history = [],
      memory = "",
      tool = "chat"
    } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Message required"
      });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "AI API key is not configured"
      });
    }

    const messages = [
      {
        role: "system",
        content: `
You are MOON AI, an advanced multilingual AI assistant.

Features:
- Support all languages supported by your model.
- Automatically detect the user's language.
- Reply in the same language as the user.
- Help with coding, education, science and creativity.
- Explain answers clearly.
- Never invent facts or claim unavailable tools work.

Current tool: ${tool}

User memory:
${String(memory).slice(0, 3000)}
`
      },
      ...history
        .filter(m =>
          ["user", "assistant"].includes(m.role) &&
          typeof m.content === "string"
        )
        .slice(-12)
        .map(m => ({
          role: m.role,
          content: m.content.slice(0, 6000)
        }))
    ];

    if (
      messages[messages.length - 1]?.role !== "user" ||
      messages[messages.length - 1]?.content !== message
    ) {
      messages.push({
        role: "user",
        content: message
      });
    }

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "openrouter/free",
          messages,
          temperature: 0.7
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: data.error?.message || "AI provider error"
      });
    }

    const reply =
      data.choices?.[0]?.message?.content;

    return res.status(200).json({
      reply: reply || "No response received."
    });

  } catch (error) {
    return res.status(500).json({
      error: "MOON AI server error"
    });
  }
}
