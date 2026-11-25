import type { Message } from '../shared/messages';

const PE_BUTTON_CLASS = 'pe-collect-btn';

function init() {
  injectStyles();
  observeDOM();
  addCollectButtons();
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
  `;
  document.head.appendChild(style);
}

function observeDOM() {
  const observer = new MutationObserver(() => {
    addCollectButtons();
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
  const titleEl = container.querySelector('[data-test-id="pin-title"], [data-test-id="pinTitle"]');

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

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
