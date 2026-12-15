const { sendMessage, getImage } = require('../handlers/message');
const http = require('../handlers/http');

module.exports = {
  name: 'imgur',
  description: 'Upload a Messenger image to Imgur',
  async execute(id, args, token, event) {
    const url = await getImage(event.message || {}, token);
    if (!url) return sendMessage(id, { text: 'Reply to an image with imgur to upload it.' }, token);
    const { data } = await http.get('https://kaiz-apis.gleeze.com/api/imgur', { params: { url } });
    const upload = data?.uploaded;
    const text = upload?.status === 'success' && upload.image
      ? `Image uploaded to Imgur: ${upload.image}` : 'Failed to upload the image to Imgur.';
    return sendMessage(id, { text }, token);
  }
};
