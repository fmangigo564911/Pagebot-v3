const axios = require('../handlers/http');
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'chords',
  description: 'Fetch song chords',
  author: 'Deku (rest api)',
  role: 1,

  async execute(senderId, args, pageAccessToken) {
    if (!args.length) return sendMessage(senderId, { text: 'Usage: chords <song>' }, pageAccessToken);
    const query = args.join(' ');
    try {
      const apiUrl = `https://markdevs-last-api-2epw.onrender.com/search/chords?q=${encodeURIComponent(query)}`;
      const response = await axios.get(apiUrl);
      const result = response.data.chord;

      if (result?.chords) {
        const chordsMessage = `Title: ${result.title || query}\nArtist: ${result.artist || 'Unknown'}\nKey: ${result.key || 'Unknown'}\n\n${result.chords}`;

        await sendMessage(senderId, { text: chordsMessage }, pageAccessToken);

        if (result.url) {
          await sendMessage(senderId, { text: `You can also view the chords here: ${result.url}` }, pageAccessToken);
        }
      } else {
        await sendMessage(senderId, { text: 'Sorry, no chords were found for your query.' }, pageAccessToken);
      }
    } catch {
      await sendMessage(senderId, { text: 'Sorry, there was an error processing your request.' }, pageAccessToken);
    }
  }
};
