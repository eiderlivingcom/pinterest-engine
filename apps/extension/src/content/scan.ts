import type { CollectedItem, ResearchFilters } from '../shared/storage';

function words(list: string): string[] {
  return list.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
}

function matches(text: string, filters: ResearchFilters): boolean {
  const haystack = text.toLowerCase();
  const include = words(filters.include);
  if (include.length && !include.some((w) => haystack.includes(w))) return false;
  return !words(filters.exclude).some((w) => haystack.includes(w));
}

function parseCount(text: string): number {
  const m = text.match(/([\d.,]+)\s*([km])?\s+Pins?\b/i);
  if (!m) return 0;
  const unit = m[2]?.toLowerCase();
  const n = parseFloat(m[1].replace(/,/g, ''));
  return Math.round(n * (unit === 'k' ? 1_000 : unit === 'm' ? 1_000_000 : 1));
}

// Reads only what Pinterest has already rendered; the user does the searching and scrolling.
export function scanPage(filters: ResearchFilters): CollectedItem[] {
  const collectedAt = new Date().toISOString();
  const items: CollectedItem[] = [];
  const seen = new Set<string>();
  const searchTerm = location.pathname.startsWith('/search/')
    ? (new URLSearchParams(location.search).get('q') || '').trim().toLowerCase()
    : '';

  function add(type: CollectedItem['type'], key: string, data: Record<string, any>, pinterestUrl?: string) {
    if (seen.has(`${type}:${key}`)) return;
    seen.add(`${type}:${key}`);
    items.push({ type, data, pinterestUrl, collectedAt });
  }

  if (filters.keywords && searchTerm) {
    const pills = Array.from(document.querySelectorAll<HTMLElement>('[data-test-id="one-bar-pill"]'))
      .map((el) => el.innerText.trim().toLowerCase())
      .filter((text) => text && text !== 'less ai')
      // A suggestion chip narrows the current search, so the keyword is both together.
      .map((text) => (text.includes(searchTerm) ? text : `${searchTerm} ${text}`));
    for (const keyword of [searchTerm, ...pills]) {
      if (matches(keyword, filters)) add('keyword', keyword, { keyword, searchTerm });
    }
  }

  if (filters.pins) {
    document.querySelectorAll<HTMLElement>('[data-test-id="pin"]').forEach((pin) => {
      const link = pin.querySelector<HTMLAnchorElement>('a[href*="/pin/"]');
      if (!link) return;
      const img = pin.querySelector('img');
      const title = (link.getAttribute('aria-label') || '').replace(/\s*Pin page$/i, '').trim();
      const altText = (img?.alt || '').replace(/^This (may )?contains?:?\s*/i, '').trim();
      if (!matches(`${title} ${altText}`, filters)) return;
      add('pin', link.href, { url: link.href, imageUrl: img?.src || '', title, altText, searchTerm }, link.href);
    });
  }

  if (filters.boards) {
    document.querySelectorAll<HTMLElement>('[data-test-id="board-card"]').forEach((card) => {
      const link =
        card.querySelector<HTMLAnchorElement>('a[href]') ||
        card.closest<HTMLAnchorElement>('a[href]') ||
        card.closest('[role="listitem"]')?.querySelector<HTMLAnchorElement>('a[href]');
      if (!link) return;
      const name = card.innerText.split('\n')[0]?.trim() || '';
      const pinCount = parseCount(card.innerText);
      if (!name || pinCount < filters.minBoardPins || !matches(name, filters)) return;
      add('board', link.href, { url: link.href, name, pinCount, searchTerm }, link.href);
    });
  }

  return items;
}
