const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'id',
  description: 'Show your Page-scoped sender ID',
  execute(id, args, token) {
    return sendMessage(id, { text: `senderId: ${id}` }, token);
  }
};
