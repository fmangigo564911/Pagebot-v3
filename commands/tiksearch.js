const axios = require('../handlers/http');
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: "tiksearch",
  description: "Search for TikTok videos",
  role: 1,
  author: "French Clarence Mangigo",

  async execute(senderId, args, pageAccessToken) {
    try {
      const searchQuery = args.join(" ");
      if (!searchQuery) {
        return sendMessage(senderId, { text: "Usage: tiksearch <search text>" }, pageAccessToken);
      }

      const response = await axios.get(`https://apis-markdevs69v2.onrender.com/new/api/tiksearch?search=${encodeURIComponent(searchQuery)}`);
      const videos = response.data.data.videos;

      if (!Array.isArray(videos) || videos.length === 0) {
        return sendMessage(senderId, { text: "No videos found for the given search query." }, pageAccessToken);
      }

      const videoData = videos[0];
      const videoUrl = videoData?.play;
      if (!videoUrl) throw new Error('Missing video');

      const message = `📹 Tiksearch Result:\n\n👤 Post by: ${videoData.author?.nickname || 'Unknown'}\n🔗 Username: ${videoData.author?.unique_id || 'Unknown'}\n\n📝 Title: ${videoData.title || 'Untitled'}`;

      await sendMessage(senderId, { text: message }, pageAccessToken);

      await sendMessage(senderId, {
        attachment: {
          type: 'video',
          payload: {
            url: videoUrl,
            is_reusable: true
          }
        }
      }, pageAccessToken);
    } catch {
      await sendMessage(senderId, { text: "An error occurred while processing the request." }, pageAccessToken);
    }
  }
};
