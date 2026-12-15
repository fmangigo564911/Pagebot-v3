const config = require('../config');
const { graph } = require('../handlers/message');
const { listCommands } = require('../handlers/registry');

async function syncMenu() {
  const commands = listCommands().map(({ name, description }) => ({ name, description }));
  const data = await graph(config.pageAccessToken, 'me/messenger_profile', {
    commands: [{ locale: 'default', commands }]
  });
  if (data.result !== 'success') throw new Error('Menu update was not acknowledged');
  console.log(`Published ${commands.length} Page commands.`);
}

if (require.main === module) {
  syncMenu().catch(() => {
    console.error('Menu update failed. Check the Page token and permissions.');
    process.exitCode = 1;
  });
}

module.exports = { syncMenu };
