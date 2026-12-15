const axios = require('../handlers/http');
const { sendMessage } = require("../handlers/message");

module.exports = {
  name: "uid",
  description: "Find Facebook ID using a profile link",
  role: 1,
  author: "Clarence",

  async execute(senderId, args, pageAccessToken) {
    const profileUrl = args.join(" ");

    if (!profileUrl) {
      await sendMessage(senderId, {
        text: `Usage: uid [Facebook profile URL]`
      }, pageAccessToken);
      return;
    }

    try {
      const res = await axios.get(`https://api.joshweb.click/api/findid`, {
        params: { url: profileUrl }
      });

      const { status, result } = res.data;

      if (status && result) {
        await sendMessage(senderId, {
          text: `🔍 Facebook ID: ${result}`
        }, pageAccessToken);
      } else {
        throw new Error("Unable to retrieve Facebook ID");
      }
    } catch {
      await sendMessage(senderId, {
        text: `Error retrieving Facebook ID. Please try again or check your input.`
      }, pageAccessToken);
    }
  }
};
