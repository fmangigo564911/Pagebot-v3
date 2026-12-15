const http = require('../handlers/http');
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'wiki',
  description: 'Find a Wikipedia summary',
  author: 'Clarence',
  async execute(id, args, token) {
    const query = args.join(' ').trim();
    if (!query) return sendMessage(id, { text: 'Usage: wiki <topic>' }, token);
    const { data } = await http.get('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(query), {
      headers: { 'User-Agent': 'Pagebot-v3/1.0 (https://github.com/frenchmangigo/Pagebot-v3)' },
      validateStatus: status => status === 200 || status === 404
    });
    const text = data?.extract
      ? [data.title, data.extract, data.content_urls?.desktop?.page].filter(Boolean).join('\n\n')
      : 'No Wikipedia summary found.';
    return sendMessage(id, { text }, token);
  }
};
