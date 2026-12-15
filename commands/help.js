const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'help',
  description: 'List commands with help, help 2 or help all',
  execute(id, args, token, event, commands) {
    const all = args[0]?.toLowerCase() === 'all';
    const page = all ? 1 : Number(args[0] || 1);
    const pages = Math.ceil(commands.length / 5);
    if (!Number.isInteger(page) || page < 1 || page > pages) {
      return sendMessage(id, { text: `Choose a page from 1 to ${pages}, or send help all.` }, token);
    }
    const offset = (page - 1) * 5;
    const entries = all ? commands : commands.slice(offset, offset + 5);
    const lines = entries.map(({ name, description }, i) => `${offset + i + 1}. ${name} — ${description}`);
    const message = { text: [all ? 'All commands' : `Commands (page ${page}/${pages})`, ...lines].join('\n') };
    if (!all) {
      message.text += '\n\nSend help followed by a page number, or help all.';
      message.quick_replies = entries.map(({ name }) => ({
        content_type: 'text', title: name, payload: name.toUpperCase() + '_PAYLOAD'
      }));
    }
    return sendMessage(id, message, token);
  }
};
