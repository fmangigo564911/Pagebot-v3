const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'say',
  description: 'Generate a voice message from text',
  execute(id, args, token) {
    if (!args.length) return sendMessage(id, { text: 'Usage: say <text>' }, token);
    const url = 'https://api.joshweb.click/api/aivoice?' + new URLSearchParams({ q: args.join(' '), id: 8 });
    return sendMessage(id, { attachment: { type: 'audio', payload: { url } } }, token);
  }
};
