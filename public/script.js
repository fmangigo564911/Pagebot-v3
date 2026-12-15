const form = document.querySelector('.typing-form');
const input = form.querySelector('.typing-input');
const chat = document.querySelector('.chat-list');
const theme = document.querySelector('#theme-toggle-button');
const clear = document.querySelector('#delete-chat-button');
const historyKey = 'pagebot-history-v1';
let pending;
let messages = [];

function store(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage may be disabled or full. Chat still works in memory.
  }
}

function setTheme(light) {
  document.body.classList.toggle('light_mode', light);
  theme.textContent = light ? 'dark_mode' : 'light_mode';
  theme.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
}

function render(direction, text) {
  const row = document.createElement('div');
  row.className = 'message ' + direction;
  const content = document.createElement('div');
  content.className = 'message-content';
  const avatar = document.createElement('img');
  avatar.className = 'avatar';
  avatar.src = 'loading-42.png';
  avatar.alt = direction === 'incoming' ? 'Gemini' : 'You';
  const paragraph = document.createElement('p');
  paragraph.className = 'text';
  paragraph.textContent = text;
  content.append(avatar, paragraph);
  row.append(content);
  if (direction === 'incoming') {
    const copy = document.createElement('button');
    copy.className = 'icon material-symbols-rounded';
    copy.setAttribute('aria-label', 'Copy response');
    copy.textContent = 'content_copy';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(paragraph.textContent);
        copy.textContent = 'done';
      } catch {
        copy.textContent = 'error';
        copy.title = 'Copy unavailable. Select the text to copy it manually.';
      }
      setTimeout(() => { copy.textContent = 'content_copy'; }, 1500);
    });
    row.append(copy);
  }
  chat.append(row);
  document.body.classList.add('hide-header');
  chat.scrollTop = chat.scrollHeight;
  return row;
}

async function send(prompt) {
  prompt = prompt.trim();
  if (pending || !prompt) return;
  const controller = new AbortController();
  pending = controller;
  form.reset();
  form.querySelector('button[type="submit"]').disabled = true;
  render('outgoing', prompt);
  const waiting = render('incoming', 'Thinking…');
  waiting.classList.add('pending');
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(40000)])
    });
    const data = await response.json();
    if (controller.signal.aborted) return;
    waiting.remove();
    if (!response.ok || !data.text) {
      render('incoming', data.error || 'No response. Try again.').classList.add('error');
      return;
    }
    render('incoming', data.text);
    messages.push({ prompt, reply: data.text });
    messages = messages.slice(-50);
    store(historyKey, JSON.stringify(messages));
  } catch {
    waiting.remove();
    if (!controller.signal.aborted) render('incoming', 'Could not reach chat. Try again.').classList.add('error');
  } finally {
    if (pending === controller) {
      pending = null;
      form.querySelector('button[type="submit"]').disabled = false;
    }
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  send(input.value);
});
for (const suggestion of document.querySelectorAll('.suggestion')) {
  suggestion.addEventListener('click', () => send(suggestion.querySelector('.text').textContent));
}
theme.addEventListener('click', () => {
  setTheme(!document.body.classList.contains('light_mode'));
  store('themeColor', theme.textContent === 'dark_mode' ? 'light_mode' : 'dark_mode');
});
clear.addEventListener('click', () => {
  if (!chat.childElementCount || !confirm('Delete all chats on this device?')) return;
  pending?.abort();
  pending = null;
  form.querySelector('button[type="submit"]').disabled = false;
  messages = [];
  chat.replaceChildren();
  document.body.classList.remove('hide-header');
  store(historyKey, null);
  store('saved-chats', null);
  input.focus();
});

try {
  setTheme(localStorage.getItem('themeColor') === 'light_mode');
  const saved = JSON.parse(localStorage.getItem(historyKey));
  if (Array.isArray(saved)) {
    messages = saved.filter(item => typeof item?.prompt === 'string' && typeof item.reply === 'string').slice(-50);
    for (const { prompt, reply } of messages) {
      render('outgoing', prompt);
      render('incoming', reply);
    }
  }
} catch {
  store(historyKey, null);
}
