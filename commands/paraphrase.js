const { textCommand } = require('../handlers/text-command');

module.exports = textCommand({
  name: 'paraphrase',
  description: 'Paraphrase text',
  author: 'Clarence',
  url: 'https://kaiz-apis.gleeze.com/api/paraphrase',
  parameter: 'text',
  field: 'response'
});
