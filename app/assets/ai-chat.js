/* TikuvCAD in-app AI chat. The OpenAI key remains on the server. */
(function () {
  'use strict';
  var STORE = 'tikuvcad.ai.connection.v1';
  var history = [];
  var busy = false;
  function $(id) { return document.getElementById(id); }
  function setStatus(text, bad) {
    var el = $('aiChatStatus');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('is-error', !!bad);
  }
  function endpointUrl(value) {
    var url = String(value || '').trim().replace(/\/+$/, '');
    if (!url) return '';
    return /\/api\/chat$/i.test(url) ? url : url + '/api/chat';
  }
  function loadConfig() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE) || '{}');
      $('aiEndpoint').value = saved.endpoint || '';
      $('aiAccessToken').value = saved.token || '';
    } catch (_) {}
  }
  function saveConfig() {
    var value = { endpoint: $('aiEndpoint').value.trim(), token: $('aiAccessToken').value.trim() };
    try { localStorage.setItem(STORE, JSON.stringify(value)); } catch (_) {}
    setStatus(value.endpoint && value.token ? 'Server manzili va kirish tokeni saqlandi.' : 'Server manzili va kirish tokenini kiriting.', false);
  }
  function addBubble(role, text) {
    var list = $('aiMessages');
    var bubble = document.createElement('div');
    bubble.className = 'ai-message ' + (role === 'assistant' ? 'assistant' : 'user');
    var who = document.createElement('b');
    who.textContent = role === 'assistant' ? 'TikuvCAD AI' : 'Siz';
    var body = document.createElement('p');
    body.textContent = text;
    bubble.appendChild(who);
    bubble.appendChild(body);
    list.appendChild(bubble);
    list.scrollTop = list.scrollHeight;
  }
  function patternContext() {
    var summary = $('summary');
    var selected = document.querySelector('#patternChips .chip.active');
    var title = selected ? selected.textContent.trim() : 'Tanlanmagan';
    var text = summary ? summary.textContent.trim() : '';
    if (!text) {
      var fields = document.querySelectorAll('#fields input[data-k]');
      text = Array.prototype.map.call(fields, function (input) {
        var label = input.closest('label');
        return (label ? label.textContent.trim() : input.dataset.k) + ': ' + input.value + ' sm';
      }).join('\n');
    }
    return 'Joriy model: ' + title + '\nO‘lchov va andoza xulosasi:\n' + text;
  }
  function setBusy(value) {
    busy = value;
    $('aiSend').disabled = value;
    $('aiPrompt').disabled = value;
    $('aiSend').textContent = value ? 'Yuborilmoqda…' : 'Yuborish';
  }
  async function send() {
    if (busy) return;
    var prompt = $('aiPrompt').value.trim();
    if (!prompt) return;
    var endpoint = endpointUrl($('aiEndpoint').value);
    var token = $('aiAccessToken').value.trim();
    if (!endpoint || !token) {
      setStatus('Avval AI server manzili va kirish tokenini sozlang.', true);
      return;
    }
    var content = prompt;
    if ($('aiAttachPattern').checked) content += '\n\n' + patternContext();
    history.push({ role: 'user', content: content });
    if (history.length > 12) history = history.slice(-12);
    addBubble('user', prompt);
    $('aiPrompt').value = '';
    setBusy(true);
    setStatus('AI javob tayyorlamoqda…', false);
    try {
      var response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-TikuvCAD-Token': token },
        body: JSON.stringify({ messages: history })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(data.error || ('Server xatosi: ' + response.status));
      if (!data.answer || typeof data.answer !== 'string') throw new Error('Server javobi noto‘g‘ri formatda.');
      history.push({ role: 'assistant', content: data.answer });
      if (history.length > 12) history = history.slice(-12);
      addBubble('assistant', data.answer);
      setStatus('Ulandi · javob olindi.', false);
    } catch (error) {
      history.pop();
      setStatus(error.message || 'Ulanishda xatolik yuz berdi.', true);
    } finally {
      setBusy(false);
      $('aiPrompt').focus();
    }
  }
  function clearChat() {
    history = [];
    $('aiMessages').textContent = '';
    addBubble('assistant', 'Assalomu alaykum! Men TikuvCAD yordamchisiman. O‘lchov, andoza, konstruksiya va ishlab chiqarish bo‘yicha savolingizni yozing.');
    setStatus('Yangi suhbat boshlandi.', false);
  }
  function init() {
    if (!$('aiMessages')) return;
    loadConfig();
    $('aiSaveConfig').addEventListener('click', saveConfig);
    $('aiSend').addEventListener('click', send);
    $('aiClear').addEventListener('click', clearChat);
    $('aiPrompt').addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        send();
      }
    });
    clearChat();
    setStatus('AI server manzili va kirish tokenini sozlang.', false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
