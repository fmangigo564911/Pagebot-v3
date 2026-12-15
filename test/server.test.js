const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { once } = require('node:events');
const axios = require('axios');
const config = require('../config');
const http = require('../handlers/http');
const { handleMessage } = require('../handlers/handle');
const { sendMessage } = require('../handlers/message');
const { commands } = require('../handlers/registry');
const { syncMenu } = require('../scripts/sync-menu');
const app = require('../api');
let server, url, calls, provider;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port;
});
after(() => server.close());
beforeEach(() => {
  Object.assign(config, {
    verifyToken: 'verify', appSecret: 'test-secret', pageAccessToken: 'token',
    geminiKey: 'test-key', adminIds: ['admin'], shotiKey: '', graphVersion: 'v27.0'
  });
  calls = [];
  provider = () => { throw new Error('Unexpected service call'); };
  axios.defaults.adapter = http.defaults.adapter = async request => {
    const body = request.data && JSON.parse(request.data);
    calls.push({ ...request, body });
    if (request.url.endsWith('/me/messages')) return { data: { message_id: 'success' } };
    if (request.url.endsWith('/me/messenger_profile')) return { data: { result: 'success' } };
    return provider(request, body);
  };
});

function post(path, body, headers = {}) {
  return fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body });
}
function webhook(object) {
  const raw = typeof object === 'string' ? object : JSON.stringify(object);
  const signature = createHmac('sha256', config.appSecret).update(raw).digest('hex');
  return post('/webhook', raw, { 'x-hub-signature-256': 'sha256=' + signature });
}
const sender = { id: 'user' };
const dispatch = (text, extra) => handleMessage({ sender, message: { text, ...extra } }, 'token');
const sent = () => calls.filter(c => c.url.endsWith('/me/messages')).map(c => c.body.message);
const answer = (...parts) => ({ data: { candidates: [{ content: { parts } }] } });

test('serves the web app, static assets and health check', async () => {
  for (const path of ['/', '/style.css', '/script.js', '/loading-42.png', '/health']) {
    assert.equal((await fetch(url + path)).status, 200);
  }
  assert.equal((await fetch(url + '/config.js')).status, 404);
  assert.equal(calls.length, 0);
});

test('verification always terminates and preserves the challenge', async () => {
  const path = url + '/webhook?hub.mode=subscribe&hub.verify_token=verify';
  assert.equal((await fetch(url + '/webhook')).status, 403);
  assert.equal((await fetch(path)).status, 400);
  assert.equal(await (await fetch(path + '&hub.challenge=00123')).text(), '00123');
  config.verifyToken = '';
  assert.equal((await fetch(path)).status, 503);
});

test('invalid or unsigned webhook requests do not dispatch', async () => {
  assert.equal((await post('/webhook', '{}')).status, 403);
  assert.equal((await post('/webhook', '{}', { 'x-hub-signature-256': 'sha256=' + '0'.repeat(64) })).status, 403);
  assert.equal((await webhook('{')).status, 400);
  assert.equal((await webhook({ object: 'other' })).status, 404);
  assert.equal((await webhook({ object: 'page' })).status, 400);
  config.appSecret = '';
  assert.equal((await post('/webhook', '{}')).status, 503);
  assert.equal(calls.length, 0);
});

test('signed batches handle postbacks, duplicate deliveries, echoes and missing events', async () => {
  const event = { sender, message: { text: '/ID', mid: 'm1' } };
  const result = await webhook({ object: 'page', entry: [null, {}, { messaging: [
    null, {}, event, event, { sender, message: { is_echo: true, text: 'id' } },
    { sender, postback: { payload: 'GET_STARTED' } }
  ] }] });
  assert.equal(await result.text(), 'EVENT_RECEIVED');
  assert.equal(sent().length, 2);
  assert.equal(sent()[0].text, 'senderId: user');
  assert.equal(sent()[1].quick_replies.length, 5);
  assert.equal(calls[0].headers.Authorization, 'Bearer token');
  assert.ok(!calls[0].url.includes('token'));
});

test('help pagination, quick replies and role restrictions use the same registry', async () => {
  await dispatch(' HeLp   2 ');
  await dispatch('ignored', { quick_reply: { payload: 'ID_PAYLOAD' } });
  await dispatch('help all');
  await dispatch('help 500');
  await dispatch('freesms');
  await dispatch('/unknown');
  assert.match(sent()[0].text, /page 2/);
  assert.equal(sent()[1].text, 'senderId: user');
  assert.doesNotMatch(sent()[2].text, /freesms|nglspam|shoti/);
  assert.match(sent()[3].text, /Choose a page/);
  assert.match(sent()[4].text, /unavailable/);
  assert.match(sent()[5].text, /Unknown command/);
  assert.equal(calls.length, 6);
});

test('every public command responds to a bare name without contacting a provider', async () => {
  for (const name of commands.keys()) {
    calls = [];
    await dispatch(name);
    assert.equal(calls.length, 1, name);
    assert.ok(sent()[0]?.text, name);
  }
});

test('menu sync only includes available public commands', async () => {
  await syncMenu();
  const names = calls[0].body.commands[0].commands.map(c => c.name);
  assert.ok(names.includes('id'));
  assert.ok(!names.includes('freesms') && !names.includes('shoti'));
});

test('message chunks retain line breaks and emoji and only end with quick replies', async () => {
  const text = 'a'.repeat(1999) + '🌏\n' + 'b'.repeat(2100);
  await sendMessage('user', { text, quick_replies: [{ title: 'help' }] }, 'token');
  assert.equal(sent().map(m => m.text).join(''), text);
  assert.ok(sent().every(m => m.text.length <= 2000 && m.text.isWellFormed()));
  assert.equal(sent().filter(m => m.quick_replies).length, 1);
  assert.equal(sent().at(-1).quick_replies[0].title, 'help');
});

test('AI fallback keeps the original prompt and uses only visible answer parts', async () => {
  provider = () => answer({ text: 'hidden', thought: true }, { text: 'Hello' }, { text: ' world' });
  await dispatch('How  are you?');
  assert.equal(calls[0].body.contents[0].parts[0].text, 'How  are you?');
  assert.equal(calls[0].headers['x-goog-api-key'], 'test-key');
  assert.equal(sent()[0].text, 'Hello world');
});

test('an image reply performs a single attachment lookup and submits image bytes', async () => {
  provider = req => {
    if (req.url.endsWith('/attachments')) return { data: { data: [{ image_data: { url: 'https://s.fbcdn.net/image' } }] } };
    if (req.url.endsWith('/image')) return { data: Buffer.from('image'), headers: { 'content-type': 'image/jpeg' } };
    return answer({ text: 'A photo' });
  };
  await dispatch('ai describe', { reply_to: { mid: 'm2' } });
  assert.equal(calls.length, 4);
  assert.equal(calls[2].body.contents[0].parts[1].inline_data.data, Buffer.from('image').toString('base64'));
  assert.equal(sent()[0].text, 'A photo');
});

test('provider errors are contained and missing optional fields work', async () => {
  provider = () => ({ data: [{ word: 'test', meanings: [{ definitions: [{ definition: 'A check' }] }] }] });
  await dispatch('dictionary test');
  provider = () => ({ data: {} });
  await dispatch('gpt4 test');
  assert.match(sent()[0].text, /A check/);
  assert.match(sent()[1].text, /try again/i);
});

test('web chat validates prompts and handles missing config and empty responses', async () => {
  const chat = prompt => post('/api/chat', JSON.stringify({ prompt }));
  assert.equal((await chat(' ')).status, 400);
  assert.equal((await chat('x'.repeat(4001))).status, 400);
  assert.equal((await post('/api/chat', '{')).status, 400);
  provider = () => ({ data: {} });
  assert.equal((await chat('hi')).status, 502);
  provider = () => answer({ text: 'Hello' });
  assert.deepEqual(await (await chat('hi')).json(), { text: 'Hello' });
  config.geminiKey = '';
  assert.equal((await chat('hello')).status, 503);
});

test('text providers use their own parameter and result fields', async () => {
  const cases = {
    blackbox: ['message', 'response'], gpt3: ['ask', 'reply'], gpt4: ['query', 'respond'],
    humanize: ['q', 'response'], mixtral: ['q', 'response'], paraphrase: ['text', 'response'],
    sim: ['q', 'respond']
  };
  for (const [name, [parameter, field]] of Object.entries(cases)) {
    calls = [];
    provider = request => ({ data: { [field]: request.params[parameter] } });
    await dispatch(name + ' Hello & goodbye');
    assert.equal(sent()[0].text, 'Hello & goodbye', name);
  }
});

test('media commands deliver ordered attachments with optional metadata', async () => {
  const link = 'https://example.org/media';
  const cases = [
    ['lyrics Song', { result: { lyrics: 'Lines', image: link } }, ['text', 'image']],
    ['chords Song', { chord: { chords: 'C G', url: link } }, ['text', 'text']],
    ['spotify Song', [{ name: 'Song', track: link, download: link, image: link }], ['text', 'image', 'audio']],
    ['pinterest cat', { result: [link, link, link, link] }, ['image', 'image', 'image']],
    ['tiksearch cat', { data: { videos: [{ play: link }] } }, ['text', 'video']],
    ['gen cat', {}, ['image']],
    ['say hello', {}, ['audio']],
    ['hack example 1234', {}, ['image']],
    ['shoti', { shotiurl: link }, ['video']]
  ];
  config.shotiKey = 'mock';
  for (const [command, data, expected] of cases) {
    calls = [];
    provider = () => ({ data });
    await dispatch(command);
    assert.deepEqual(sent().map(message => message.attachment?.type || 'text'), expected, command);
    for (const message of sent()) assert.doesNotMatch(message.text || '', /undefined|NaN/);
  }
});

test('lookup commands and image uploads consume expected provider results', async () => {
  for (const [command, data, expected] of [
    ['wiki Earth', { extract: 'Our planet' }, 'Our planet'],
    ['detect Hello', { ai: 0, human: 100 }, '100'],
    ['uid https://example.org', { status: true, result: '123' }, '123'],
    ['imgur', { uploaded: { status: 'success', image: 'https://example.org/img' } }, 'example.org/img']
  ]) {
    calls = [];
    provider = () => ({ data });
    await dispatch(command, { attachments: [{ type: 'image', payload: { url: 'https://s.fbcdn.net/test' } }] });
    assert.ok(sent()[0].text.includes(expected), command);
  }
});

test('rate limiting rejects repeated browser prompts', async () => {
  provider = () => answer({ text: 'OK' });
  let response;
  for (let count = 0; count < 16; count++) {
    response = await post('/api/chat', JSON.stringify({ prompt: 'hello' }));
    if (response.status === 429) break;
  }
  assert.equal(response.status, 429);
  assert.ok(calls.length < 16);
});
