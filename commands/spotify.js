const axios = require('../handlers/http');
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: "spotify",
  description: "Search for a Spotify track using a keyword",
  role: 1,
  author: "developer",

  async execute(senderId, args, pageAccessToken) {
    const searchQuery = args.join(" ");

    if (!searchQuery) {
      return sendMessage(senderId, {
        text: `Usage: spotify [music title]`
      }, pageAccessToken);
    }

    try {
      const res = await axios.get('https://hiroshi-api.onrender.com/tiktok/spotify', {
        params: { search: searchQuery }
      });

      if (!Array.isArray(res.data) || res.data.length === 0) {
        throw new Error("No results found");
      }

      const { name: trackName, download, image, track } = res.data[0];
      if (!trackName || !track) throw new Error('Missing track information');

      await sendMessage(senderId, {
        text: `🎶 Now playing: ${trackName}\n\n🔗 Spotify Link: ${track}`
      }, pageAccessToken);

      if (image) await sendMessage(senderId, {
        attachment: {
          type: "image",
          payload: {
            url: image
          }
        }
      }, pageAccessToken);

      if (download) await sendMessage(senderId, {
        attachment: {
          type: "audio",
          payload: {
            url: download
          }
        }
      }, pageAccessToken);

    } catch {
      await sendMessage(senderId, {
        text: `Error retrieving the Spotify track. Please try again or check your input.`
      }, pageAccessToken);
    }
  }
};
