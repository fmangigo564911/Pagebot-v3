const { sendMessage, getImage } = require('../handlers/message');
const { generate } = require('../handlers/gemini');
const config = require('../config');

module.exports = {
  name: 'ai',
  description: 'Ask Gemini a question or reply to an image',
  async execute(id, args, token, event) {
    if (!config.geminiKey) {
      return sendMessage(id, { text: 'AI is not configured. Send help to see other commands.' }, token);
    }
    const message = event.message || {};
    const previous = message.reply_to?.message;
    const prompt = [typeof previous === 'string' ? previous : '', ...args].join(' ').trim();
    const image = await getImage(message, token);
    if (!prompt && !image) return sendMessage(id, { text: 'Send ai followed by a question or image.' }, token);
    const text = await generate(prompt || 'Describe this image.', image);
    return sendMessage(id, { text }, token);
  }
};
