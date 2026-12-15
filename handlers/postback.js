const { handleMessage } = require('./handle');

function handlePostback(event, token) {
  const payload = event?.postback?.payload;
  if (typeof payload !== 'string' || !payload.trim()) return;
  const name = payload.trim().replace(/_PAYLOAD$/i, '').toLowerCase();
  const text = name === 'get_started' ? 'help' : '/' + name.replace(/^\//, '');
  return handleMessage({ sender: event.sender, message: { text } }, token);
}

module.exports = { handlePostback };
