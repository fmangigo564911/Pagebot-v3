const axios = require('axios');
const config = require('../config');

async function generate(prompt, imageUrl) {
  const parts = [{ text: prompt }];
  if (imageUrl) {
    const { hostname, protocol } = new URL(imageUrl);
    if (protocol !== 'https:' || !/\.(fbcdn\.net|facebook\.com|fbsbx\.com)$/.test(hostname)) {
      throw new Error('Unsupported Messenger image');
    }
    const image = await axios.get(imageUrl, {
      responseType: 'arraybuffer', timeout: 10000, maxContentLength: 6 * 1024 * 1024, maxRedirects: 0
    });
    const mimeType = image.headers['content-type']?.split(';')[0];
    if (!/^image\/(jpeg|png|webp|gif)$/.test(mimeType)) throw new Error('Unsupported image type');
    parts.push({ inline_data: { mime_type: mimeType, data: Buffer.from(image.data).toString('base64') } });
  }
  const { data } = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`,
    { contents: [{ role: 'user', parts }] },
    { headers: { 'x-goog-api-key': config.geminiKey }, timeout: 30000, maxRedirects: 0 }
  );
  const text = data?.candidates?.[0]?.content?.parts
    ?.filter(part => !part.thought && typeof part.text === 'string')
    .map(part => part.text).join('').trim();
  if (!text) throw new Error('No response text');
  return text;
}

module.exports = { generate };
