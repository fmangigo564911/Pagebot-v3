const { existsSync } = require('node:fs');
const { join } = require('node:path');

const envFile = join(__dirname, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;
module.exports = {
  pageAccessToken: env.PAGE_ACCESS_TOKEN?.trim(),
  verifyToken: env.VERIFY_TOKEN?.trim(),
  appSecret: env.APP_SECRET?.trim(),
  adminIds: (env.ADMIN_IDS || '').split(',').map(id => id.trim()).filter(Boolean),
  graphVersion: env.GRAPH_API_VERSION || 'v27.0',
  geminiKey: env.GEMINI_API_KEY?.trim(),
  geminiModel: env.GEMINI_MODEL || 'gemini-3.6-flash',
  shotiKey: env.SHOTI_API_KEY?.trim()
};
