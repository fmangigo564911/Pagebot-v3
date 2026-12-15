const { textCommand } = require('../handlers/text-command');

module.exports = textCommand({
  name: 'blackbox',
  description: 'Ask Blackbox AI',
  author: 'Kiana',
  url: 'https://clarence-rest-apiv1.onrender.com/api/blackbox',
  parameter: 'message',
  field: 'response'
});
