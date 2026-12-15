const { textCommand } = require('../handlers/text-command');

module.exports = textCommand({
  name: 'gpt4',
  description: 'Ask GPT-4',
  author: 'coffee',
  url: 'https://markdevs-last-api-2epw.onrender.com/api/v2/gpt4',
  parameter: 'query',
  field: 'respond'
});
