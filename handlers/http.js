const axios = require('axios');

module.exports = axios.create({
  timeout: 15000,
  maxContentLength: 1024 * 1024,
  maxRedirects: 3
});
