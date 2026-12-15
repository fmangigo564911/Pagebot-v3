const http = require('../handlers/http');
const { sendMessage } = require('../handlers/message');

module.exports = {
  name: 'dictionary',
  description: 'Look up an English word',
  author: 'French Clarence Mangigo',
  async execute(id, args, token) {
    const word = args.join(' ').trim();
    if (!word) return sendMessage(id, { text: 'Usage: dictionary <word>' }, token);
    const { data } = await http.get('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word), {
      validateStatus: status => status === 200 || status === 404
    });
    const entry = data?.[0];
    if (!entry?.meanings?.length) return sendMessage(id, { text: `No definitions found for "${word}".` }, token);
    const lines = [entry.word || word, entry.phonetic || entry.phonetics?.find(p => p.text)?.text];
    for (const meaning of entry.meanings) {
      const first = meaning.definitions?.[0];
      if (!first?.definition) continue;
      lines.push(`${meaning.partOfSpeech || 'Definition'}: ${first.definition}`, first.example);
    }
    return sendMessage(id, { text: lines.filter(Boolean).join('\n') }, token);
  }
};
