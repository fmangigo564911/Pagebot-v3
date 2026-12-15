const http = require('../handlers/http');
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'detect',
  description: 'Estimate whether text was AI-generated',
  author: 'Clarence',
  async execute(id, args, token) {
    if (!args.length) return sendMessage(id, { text: 'Usage: detect <text>' }, token);
    const { data } = await http.get('https://kaiz-apis.gleeze.com/api/aidetector-v2', {
      params: { q: args.join(' ') }
    });
    if (data?.ai == null || data.human == null) throw new Error('No estimate');
    return sendMessage(id, { text: `AI estimate: ${data.ai}\nHuman estimate: ${data.human}` }, token);
  }
};
