const { sendMessage } = require('../handlers/message');
const http = require('../handlers/http');
const config = require('../config');

module.exports = {
  name: 'shoti',
  description: 'Send a random short video',
  author: 'Heru',
  async execute(id, args, token) {
    const { data } = await http.get('https://betadash-shoti-yazky.vercel.app/shotizxx', {
      params: { apikey: config.shotiKey }
    });
    if (!data?.shotiurl) throw new Error('Missing video');
    if (data.username) await sendMessage(id, { text: `Video by ${data.username}` }, token);
    return sendMessage(id, { attachment: { type: 'video', payload: { url: data.shotiurl } } }, token);
  }
};
