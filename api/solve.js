module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();

  const { code, action, question, image, history, auto, short } = req.body || {};

  if (!process.env.ACCESS_CODE || code !== process.env.ACCESS_CODE) {
    return res.status(401).json({ answer: "Неверный код доступа" });
  }
  if (action === "check") return res.status(200).json({ ok: true });

  let system =
    "Ты умный помощник. Отвечай на языке пользователя, коротко и по делу. " +
    "Если на изображении тест или вопрос, сначала дай правильный ответ (вариант или текст), затем одно короткое пояснение. " +
    "Если изображения нет, отвечай как обычный ИИ-ассистент.";
  if (auto) {
    system += " Это режим автоматического слежения за экраном: если на экране нет вопроса или теста, ответь только символом —";
  }
  if (short) {
    system += " Ответь максимально коротко: только правильный ответ и, если нужно, одно короткое предложение. Если вопросов несколько, ответь по номерам. Без markdown.";
  }

  const contents = (history || []).slice(-12)
    .filter(h => h && h.text)
    .map(h => ({
      role: h.role === "model" ? "model" : "user",
      parts: [{ text: String(h.text).slice(0, 4000) }]
    }));

  const parts = [];
  if (image) parts.push({ inline_data: { mime_type: "image/jpeg", data: image } });
  parts.push({ text: question || "Привет" });
  contents.push({ role: "user", parts });

  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents
        })
      }
    );
    const data = await r.json();
    const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
    if (!text) {
      const msg = data.error?.code === 429
        ? "Лимит запросов Gemini. Подожди минуту."
        : "Ошибка: " + (data.error?.message || JSON.stringify(data).slice(0, 300));
      return res.status(200).json({ error: true, answer: msg });
    }
    res.status(200).json({ answer: text });
  } catch (e) {
    res.status(200).json({ error: true, answer: "Ошибка сервера: " + e.message });
  }
};
    "Если изображения нет, отвечай как обычный ИИ-ассистент. " +
    "Приложенное изображение — снимок экрана пользователя, он уже отправлен. Никогда не проси прислать скриншот или фото: если вопроса не видно, коротко опиши, что на экране.";
