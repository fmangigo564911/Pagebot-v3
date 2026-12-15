const { textCommand } = require('../handlers/text-command');

module.exports = textCommand({
  name: 'mixtral',
  description: 'Ask Mixtral AI',
  author: 'French Clarence Mangigo',
  url: 'https://clarence-rest-apiv1.onrender.com/api/mixtral-8b',
  parameter: 'q',
  field: 'response'
});
