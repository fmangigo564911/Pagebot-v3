const { textCommand } = require('../handlers/text-command');

module.exports = textCommand({
  name: 'gpt3',
  description: 'Ask GPT-3.5 Turbo',
  author: 'Kiana',
  url: 'https://openai-rest-api.vercel.app/hercai',
  parameter: 'ask',
  field: 'reply',
  params: { model: 'turbo' }
});
