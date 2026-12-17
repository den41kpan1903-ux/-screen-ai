module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();

  const { image, question, code } = req.body;

  if (code !== process.env.ACCESS_CODE) {
    return res.status(401).json({ answer: "Неверный код доступа" });
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              { inline_data: { mime_type: "image/jpeg", data: image } },
              { text: question || "Опиши, что на экране, и ответь на вопросы, если они там есть." }
            ]
          }]
        })
      }
    );
    const data = await r.json();
    const text = data.candidates?.[0]?.content?.parts?.map(p => p.text).join("");
    res.status(200).json({ answer: text || "Ошибка: " + JSON.stringify(data) });
  } catch (e) {
    res.status(500).json({ answer: "Ошибка сервера: " + e.message });
  }
};
