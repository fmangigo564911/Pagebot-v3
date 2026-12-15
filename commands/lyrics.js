const axios = require('../handlers/http');
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'lyrics',
  description: 'Fetch song lyrics',
  author: 'Deku (rest api)',
  role: 1,

  async execute(senderId, args, pageAccessToken) {
    if (!args.length) return sendMessage(senderId, { text: 'Usage: lyrics <song>' }, pageAccessToken);
    const query = args.join(' ');
    try {
      const apiUrl = `https://api.joshweb.click/search/lyrics?q=${encodeURIComponent(query)}`;
      const response = await axios.get(apiUrl);
      const result = response.data.result;

      if (result?.lyrics) {
        const lyricsMessage = `Title: ${result.title || query}\nArtist: ${result.artist || 'Unknown'}\n\n${result.lyrics}`;

        await sendMessage(senderId, { text: lyricsMessage }, pageAccessToken);

        if (result.image) {
          await sendMessage(senderId, {
            attachment: {
              type: 'image',
              payload: {
                url: result.image,
                is_reusable: true,
              },
            },
          }, pageAccessToken);
        }
      } else {
        await sendMessage(senderId, { text: 'Sorry, no lyrics were found for your query.' }, pageAccessToken);
      }
    } catch {
      await sendMessage(senderId, { text: 'Sorry, there was an error processing your request.' }, pageAccessToken);
    }
  },
};
