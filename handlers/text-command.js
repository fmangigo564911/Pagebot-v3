const http = require('./http');
const { sendMessage } = require('./message');

// The older text services use the same request flow but different response keys.
function textCommand({ name, description, author, url, parameter, field, params = {} }) {
  return {
    name, description, author,
    async execute(id, args, token) {
      const input = args.join(' ').trim();
      if (!input) return sendMessage(id, { text: `Usage: ${name} <text>` }, token);
      const { data } = await http.get(url, { params: { ...params, [parameter]: input } });
      const text = data?.[field];
      if (typeof text !== 'string' || !text.trim()) throw new Error('Missing text from service');
      return sendMessage(id, { text }, token);
    }
  };
}

module.exports = { textCommand };
