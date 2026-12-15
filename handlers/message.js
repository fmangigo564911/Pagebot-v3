const axios = require('axios');
const config = require('../config');

async function graph(token, path, body) {
  if (!token) throw new Error('Missing Page access token');
  const { data } = await axios({
    method: body ? 'POST' : 'GET',
    url: `https://graph.facebook.com/${config.graphVersion}/${path}`,
    headers: { Authorization: `Bearer ${token}` },
    data: body,
    timeout: 10000,
    maxRedirects: 0
  });
  if (!data || data.error || typeof data !== 'object') throw new Error('Messenger request failed');
  return data;
}

// Messenger accepts 2,000 characters. Keep line breaks and surrogate pairs intact.
function splitText(text) {
  const chunks = [];
  let chunk = '';
  for (const character of text) {
    if (chunk.length + character.length > 2000) {
      chunks.push(chunk);
      chunk = '';
    }
    chunk += character;
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}

async function sendMessage(senderId, message, token) {
  if (!senderId) throw new Error('Missing recipient');
  const send = part => graph(token, 'me/messages', {
    recipient: { id: senderId }, messaging_type: 'RESPONSE', message: part
  });
  if (message?.attachment) {
    const url = message.attachment.payload?.url;
    if (!URL.canParse(url) || !['http:', 'https:'].includes(new URL(url).protocol)) {
      throw new Error('Invalid attachment URL');
    }
    return send(message);
  }
  if (typeof message?.text !== 'string' || !message.text.trim()) throw new Error('Empty response');
  if (message.text.length > 20000) throw new Error('Response too long');
  const chunks = splitText(message.text);
  for (const [i, text] of chunks.entries()) {
    await send(i === chunks.length - 1 ? { ...message, text } : { text });
  }
}

async function getImage(message, token) {
  const direct = message.attachments?.find?.(item => item?.type === 'image')?.payload?.url;
  if (direct) return direct;
  const mid = message.reply_to?.mid;
  if (typeof mid !== 'string' || !mid) return;
  const result = await graph(token, `${encodeURIComponent(mid)}/attachments`);
  return result.data?.find(item => item?.image_data?.url)?.image_data.url;
}

module.exports = { sendMessage, getImage, graph, splitText };
