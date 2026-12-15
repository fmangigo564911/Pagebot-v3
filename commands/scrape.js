const axios = require('../handlers/http');
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'scrape',
  description: 'Scrape the HTML content of a given URL',
  author: 'Clarence',
  role: 1,
  async execute(senderId, args, pageAccessToken) {
    if (args.length === 0) {
      await sendMessage(senderId, { text: 'Please provide a URL to scrape.' }, pageAccessToken);
      return;
    }

    const url = args[0];
    try {
      const apiUrl = `https://kaiz-apis.gleeze.com/api/scrape?url=${encodeURIComponent(url)}`;
      const response = await axios.get(apiUrl);
      const htmlData = response.data.data?.slice(0, 8000);

      await sendMessage(senderId, { text: htmlData }, pageAccessToken);
    } catch {
      await sendMessage(senderId, { text: 'Sorry, there was an error processing your request.' }, pageAccessToken);
    }
  }
};
