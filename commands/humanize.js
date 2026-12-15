const { textCommand } = require('../handlers/text-command');

module.exports = textCommand({
  name: 'humanize',
  description: 'Rephrase text in a conversational tone',
  author: 'Clarence',
  url: 'https://kaiz-apis.gleeze.com/api/humanizer',
  parameter: 'q',
  field: 'response'
});
