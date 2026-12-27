module.exports = async (req, res) => {
  if (req.method !== 'POST')
    return res.status(405).json({ answer: 'Нужен POST' });

  const { image, question, code } = req.body || {};
  if (String(code) !== process.env.ACCESS_CODE)
    return res.status(401).json({ answer: 'Неверный код' });
  if (!image)
    return res.status(400).json({ answer: 'Скриншот не пришёл' });

  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const data = String(image).replace(/^data:.*?,/, '').replace(/\s/g, '');
  const prompt = (question || '') +
    '\nНайди вопрос на скриншоте и реши его. ' +
    'Не здоровайся. Напиши только правильный ответ. ' +
    'Если вопроса не видно, напиши: Вопрос не найден.';

  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ parts: [
          { inline_data: { mime_type: 'image/jpeg', data } },
          { text: prompt }
        ] }]
      })
    }
  );
  const json = await r.json();
  const answer = json.candidates?.[0]?.content?.parts
    ?.map(p => p.text || '').join('')
    || 'Ошибка: ' + (json.error?.message || 'пустой ответ');
  res.status(200).json({ answer });
};
