import type { Message } from '../shared/messages';
import { scanPage } from './scan';

const PE_BUTTON_CLASS = 'pe-collect-btn';

function init() {
  injectStyles();
  observeDOM();
  addCollectButtons();
  initPublishingAssistant();
}

function injectStyles() {
  const style = document.createElement('style');
  style.textContent = `
    .${PE_BUTTON_CLASS} {
      position: absolute;
      top: 8px;
      right: 8px;
      z-index: 999;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #DC0037;
      color: white;
      border: 2px solid white;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.15s;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
      font-family: system-ui, sans-serif;
    }
    .${PE_BUTTON_CLASS}:hover {
      background: #B8002E;
      transform: scale(1.1);
    }
    .${PE_BUTTON_CLASS}.pe-collected {
      background: #10b981;
    }
    [data-test-id="pin"]:hover .${PE_BUTTON_CLASS},
    [data-test-id="pinWrapper"]:hover .${PE_BUTTON_CLASS},
    [data-test-id="board-card"]:hover .${PE_BUTTON_CLASS},
    .pe-parent-hover:hover .${PE_BUTTON_CLASS} {
      opacity: 1;
    }
    .pe-toast {
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 10000;
      background: #DC0037;
      color: white;
      padding: 10px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-family: system-ui, sans-serif;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      animation: pe-slide-in 0.3s ease;
    }
    @keyframes pe-slide-in {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    .pe-publish-panel {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 10001;
      width: 320px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 30px rgba(0,0,0,0.12);
      font-family: system-ui, sans-serif;
      overflow: hidden;
    }
    .pe-publish-panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      background: #DC0037;
      color: white;
    }
    .pe-publish-panel-header h3 {
      font-size: 14px;
      font-weight: 600;
      margin: 0;
    }
    .pe-publish-panel-body {
      padding: 16px;
    }
    .pe-publish-field {
      margin-bottom: 12px;
    }
    .pe-publish-field label {
      display: block;
      font-size: 11px;
      font-weight: 600;
      color: #666;
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .pe-publish-field .pe-value {
      font-size: 13px;
      color: #333;
      line-height: 1.4;
      word-break: break-word;
    }
    .pe-publish-field .pe-value.pe-truncate {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .pe-publish-actions {
      display: flex;
      gap: 8px;
      margin-top: 16px;
    }
    .pe-publish-btn {
      flex: 1;
      padding: 8px 12px;
      border-radius: 8px;
      border: none;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.15s;
    }
    .pe-publish-btn:hover { opacity: 0.9; }
    .pe-publish-btn-primary {
      background: #DC0037;
      color: white;
    }
    .pe-publish-btn-secondary {
      background: #f3f4f6;
      color: #333;
    }
    .pe-publish-btn-success {
      background: #10b981;
      color: white;
    }
  `;
  document.head.appendChild(style);
}

function observeDOM() {
  const observer = new MutationObserver(() => {
    addCollectButtons();
    if (isOnPinCreationPage()) {
      checkForPublishAssist();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

function addCollectButtons() {
  addPinButtons();
  addBoardButtons();
  addSearchSuggestionListeners();
}

function addPinButtons() {
  const pins = document.querySelectorAll(
    '[data-test-id="pin"], [data-test-id="pinWrapper"]',
  );
  pins.forEach((pin) => {
    if (pin.querySelector(`.${PE_BUTTON_CLASS}`)) return;
    const container = pin as HTMLElement;
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    container.classList.add('pe-parent-hover');

    const btn = createCollectButton();
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      collectPin(container, btn);
    });
    container.appendChild(btn);
  });
}

function addBoardButtons() {
  const boards = document.querySelectorAll('[data-test-id="board-card"]');
  boards.forEach((board) => {
    if (board.querySelector(`.${PE_BUTTON_CLASS}`)) return;
    const container = board as HTMLElement;
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }

    const btn = createCollectButton();
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      collectBoard(container, btn);
    });
    container.appendChild(btn);
  });
}

function addSearchSuggestionListeners() {
  const suggestions = document.querySelectorAll(
    '[data-test-id="search-guide"], [data-test-id="search-suggestion"]',
  );
  suggestions.forEach((el) => {
    if ((el as any).__pe_listener) return;
    (el as any).__pe_listener = true;

    el.addEventListener('click', () => {
      const text = el.textContent?.trim();
      if (text) {
        collectKeyword(text);
      }
    });
  });

  const autocompleteSuggestions = document.querySelectorAll(
    '[role="option"], .autocompleteItem, [data-test-id="typeahead-option"]',
  );
  autocompleteSuggestions.forEach((el) => {
    if ((el as any).__pe_listener) return;
    (el as any).__pe_listener = true;

    el.addEventListener('click', () => {
      const text = el.textContent?.trim();
      if (text) {
        collectKeyword(text);
      }
    });
  });
}

function createCollectButton(): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = PE_BUTTON_CLASS;
  btn.textContent = 'PE';
  btn.title = 'Save to Pinterest Engine';
  return btn;
}

function collectPin(container: HTMLElement, btn: HTMLButtonElement) {
  const link = container.querySelector('a[href*="/pin/"]') as HTMLAnchorElement;
  const img = container.querySelector('img') as HTMLImageElement;
  const titleEl = container.querySelector(
    '[data-test-id="pin-title"], [data-test-id="pinTitle"]',
  );

  const data: Record<string, string> = {};
  if (link?.href) data.url = link.href;
  if (img?.src) data.imageUrl = img.src;
  if (img?.alt) data.altText = img.alt;
  if (titleEl?.textContent) data.title = titleEl.textContent.trim();

  sendCollect('pin', data, link?.href);
  markCollected(btn);
}

function collectBoard(container: HTMLElement, btn: HTMLButtonElement) {
  const link = container.querySelector('a') as HTMLAnchorElement;
  const titleEl = container.querySelector(
    '[data-test-id="board-name"], [data-test-id="boardName"]',
  );

  const data: Record<string, string> = {};
  if (link?.href) data.url = link.href;
  if (titleEl?.textContent) data.name = titleEl.textContent.trim();

  sendCollect('board', data, link?.href);
  markCollected(btn);
}

function collectKeyword(keyword: string) {
  sendCollect('keyword', { keyword, searchUrl: window.location.href });
  showToast(`Keyword saved: "${keyword}"`);
}

function sendCollect(
  type: 'keyword' | 'pin' | 'board',
  data: Record<string, string>,
  pinterestUrl?: string,
) {
  const message: Message = {
    type: 'COLLECT_ITEM',
    payload: { type, data, pinterestUrl },
  };
  chrome.runtime.sendMessage(message);
}

function markCollected(btn: HTMLButtonElement) {
  btn.classList.add('pe-collected');
  btn.textContent = '✓';
  showToast('Saved to Pinterest Engine');
}

function showToast(text: string) {
  const existing = document.querySelector('.pe-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'pe-toast';
  toast.textContent = text;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

// ─── Publishing Assistant ───

let currentPublishItem: any = null;

function isOnPinCreationPage(): boolean {
  return window.location.pathname.includes('pin-creation-tool') ||
    window.location.pathname.includes('pin-builder');
}

function initPublishingAssistant() {
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'SCAN_PAGE') {
      sendResponse({ items: scanPage(message.payload) });
    }
    if (message.type === 'FILL_PIN_FORM' && message.payload) {
      currentPublishItem = message.payload;
      showPublishPanel(message.payload);
      sendResponse({ success: true });
    }
    return true;
  });

  if (isOnPinCreationPage()) {
    checkForPublishAssist();
  }
}

async function checkForPublishAssist() {
  if (currentPublishItem) return;
  if (!isOnPinCreationPage()) return;

  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_NEXT_PUBLISH_ITEM' });
    if (response.success && response.data) {
      currentPublishItem = response.data;
      showPublishPanel(response.data);
    }
  } catch {
    // not authenticated or no items
  }
}

function showPublishPanel(item: any) {
  const existing = document.querySelector('.pe-publish-panel');
  if (existing) existing.remove();

  const panel = document.createElement('div');
  panel.className = 'pe-publish-panel';
  panel.innerHTML = `
    <div class="pe-publish-panel-header">
      <h3>PE Publishing Assistant</h3>
      <button id="pe-panel-close" style="background:none;border:none;color:white;cursor:pointer;font-size:18px;">×</button>
    </div>
    <div class="pe-publish-panel-body">
      <div class="pe-publish-field">
        <label>Title</label>
        <div class="pe-value">${escapeHtml(item.title || '')}</div>
      </div>
      <div class="pe-publish-field">
        <label>Description</label>
        <div class="pe-value pe-truncate">${escapeHtml(item.description || '')}</div>
      </div>
      <div class="pe-publish-field">
        <label>Destination URL</label>
        <div class="pe-value" style="font-size:11px;color:#666;">${escapeHtml(item.destinationUrl || '')}</div>
      </div>
      ${item.boardName ? `
      <div class="pe-publish-field">
        <label>Board</label>
        <div class="pe-value">${escapeHtml(item.boardName)}</div>
      </div>
      ` : ''}
      <div class="pe-publish-actions">
        <button id="pe-copy-fields" class="pe-publish-btn pe-publish-btn-primary">Copy All Fields</button>
        <button id="pe-mark-done" class="pe-publish-btn pe-publish-btn-success">Mark Published</button>
      </div>
      <div class="pe-publish-actions">
        <button id="pe-skip-pin" class="pe-publish-btn pe-publish-btn-secondary">Skip</button>
      </div>
    </div>
  `;

  document.body.appendChild(panel);

  panel.querySelector('#pe-panel-close')?.addEventListener('click', () => {
    panel.remove();
    currentPublishItem = null;
  });

  panel.querySelector('#pe-copy-fields')?.addEventListener('click', () => {
    const text = [
      `Title: ${item.title || ''}`,
      `Description: ${item.description || ''}`,
      `URL: ${item.destinationUrl || ''}`,
      item.boardName ? `Board: ${item.boardName}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard.writeText(text);
    showToast('Pin details copied to clipboard');
  });

  panel.querySelector('#pe-mark-done')?.addEventListener('click', async () => {
    try {
      await chrome.runtime.sendMessage({
        type: 'REPORT_PUBLISH_RESULT',
        payload: {
          queueItemId: item.id,
          success: true,
          publishedUrl: window.location.href,
        },
      });
      showToast('Pin marked as published');
      panel.remove();
      currentPublishItem = null;
      setTimeout(() => checkForPublishAssist(), 1000);
    } catch {
      showToast('Failed to report result');
    }
  });

  panel.querySelector('#pe-skip-pin')?.addEventListener('click', async () => {
    panel.remove();
    currentPublishItem = null;
    setTimeout(() => checkForPublishAssist(), 500);
  });
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
