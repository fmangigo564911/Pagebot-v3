const { commands, available, listCommands } = require('./registry');
const { sendMessage } = require('./message');

async function handleMessage(event, token) {
  const id = event?.sender?.id;
  const message = event?.message;
  if (typeof id !== 'string' || !id || !message || message.is_echo) return;

  const payload = message.quick_reply?.payload;
  const quick = typeof payload === 'string' && /^\w+_PAYLOAD$/i.test(payload);
  const text = quick ? payload.slice(0, -8) : typeof message.text === 'string' ? message.text.trim() : '';
  const image = Array.isArray(message.attachments) && message.attachments.some(a => a?.type === 'image');
  if (!text && !image) return;

  const [word, ...args] = text.split(/\s+/);
  const name = word.replace(/^\//, '').toLowerCase();
  const command = commands.get(name);
  const reply = text => sendMessage(id, { text }, token);
  if (['sms', 'nglspam'].includes(name) || (!command && (quick || text.startsWith('/')))) {
    return reply('Unknown command. Send help for the available commands.');
  }
  if (command && !available(command, id)) {
    return reply('This command is unavailable. Send help for the available commands.');
  }
  try {
    const selected = command || commands.get('ai');
    await selected.execute(id, command ? args : [text], token, event, listCommands(id));
  } catch {
    return reply('Could not complete that request. Please try again later.');
  }
}

module.exports = { handleMessage };
