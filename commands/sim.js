const { textCommand } = require('../handlers/text-command');

module.exports = textCommand({
  name: 'sim',
  description: 'Chat with SimSimi',
  author: 'Clarence',
  url: 'https://simsimi-api-new2.onrender.com/sim',
  parameter: 'q',
  field: 'respond'
});
