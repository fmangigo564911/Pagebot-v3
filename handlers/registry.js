const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');

const commands = new Map();
const directory = path.join(__dirname, '..', 'commands');
for (const file of fs.readdirSync(directory).sort()) {
  if (!file.endsWith('.js')) continue;
  const command = require(path.join(directory, file));
  if (file !== command.name + '.js' || !command.description || typeof command.execute !== 'function') {
    throw new Error(`Invalid command module: ${file}`);
  }
  commands.set(command.name, command);
}

function available(command, senderId) {
  if (command.name === 'shoti' && !config.shotiKey) return false;
  if (command.name === 'ai' && !config.geminiKey) return false;
  return command.role !== 0 || config.adminIds.includes(senderId);
}

function listCommands(senderId) {
  return [...commands.values()].filter(command => available(command, senderId));
}

module.exports = { commands, available, listCommands };
