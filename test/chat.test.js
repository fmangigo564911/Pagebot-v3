const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const { setImmediate: nextTick } = require('node:timers/promises');

function page(t, fetch, history) {
  const dom = new JSDOM(fs.readFileSync('public/index.html', 'utf8'), {
    runScripts: 'outside-only', url: 'http://localhost/'
  });
  const { window } = dom;
  t.after(() => window.close());
  window.fetch = fetch;
  window.confirm = () => true;
  window.AbortController = AbortController;
  window.AbortSignal = AbortSignal;
  if (history) window.localStorage.setItem('pagebot-history-v1', history);
  window.eval(fs.readFileSync('public/script.js', 'utf8'));
  const find = selector => window.document.querySelector(selector);
  function submit(value) {
    find('input').value = value;
    find('form').requestSubmit();
  }
  return { window, find, submit };
}

test('renders and restores responses as plain text', async t => {
  const reply = '<b>hello</b>\nNext line';
  const { find, window, submit } = page(t, async (path, options) => {
    assert.equal(path, '/api/chat');
    assert.deepEqual(JSON.parse(options.body), { prompt: 'question' });
    return Response.json({ text: reply });
  });
  submit('  question ');
  await nextTick();
  assert.equal(find('.incoming .text').textContent, reply);
  const saved = window.localStorage.getItem('pagebot-history-v1');
  const restored = page(t, undefined, saved);
  assert.equal(restored.find('.incoming .text').textContent, reply);
  assert.equal(restored.find('.incoming b'), null);
  restored.find('#theme-toggle-button').click();
  assert.ok(restored.find('body').classList.contains('light_mode'));
});

test('clear aborts a pending request and late responses stay cleared', async t => {
  const { promise, resolve } = Promise.withResolvers();
  let signal;
  const { find, window } = page(t, (url, options) => {
    signal = options.signal;
    return promise;
  });
  find('.suggestion').click();
  assert.ok(find('.pending'));
  find('#delete-chat-button').click();
  assert.equal(signal.aborted, true);
  resolve(Response.json({ text: 'Late response' }));
  await nextTick();
  assert.equal(find('.message'), null);
  assert.equal(window.localStorage.getItem('pagebot-history-v1'), null);
  assert.equal(find('#send-message-button').disabled, false);
});

test('malformed storage, blank input and failed requests allow retry', async t => {
  let count = 0;
  const { find, submit } = page(t, async () => {
    count++;
    if (count === 1) throw new Error('Offline');
    return Response.json({ text: 'Recovered' });
  }, 'broken JSON');
  submit('    ');
  assert.equal(count, 0);
  submit('hello');
  await nextTick();
  assert.ok(find('.message.error'));
  submit('try again');
  await nextTick();
  assert.equal(find('.incoming:not(.error) .text').textContent, 'Recovered');
  assert.equal(count, 2);
});
