import React, { useEffect, useState } from 'react';
import { sendMessage } from '../shared/messages';
import { DEFAULT_FILTERS, getFilters, setFilters } from '../shared/storage';
import type { CollectedItem, ResearchFilters } from '../shared/storage';

const inputStyle = {
  borderColor: 'var(--pe-border)',
  background: 'var(--pe-surface)',
  color: 'var(--pe-text)',
};

export function ResearchPanel({ disabled, onCollected }: { disabled: boolean; onCollected: () => void }) {
  const [filters, setLocal] = useState<ResearchFilters>(DEFAULT_FILTERS);
  const [status, setStatus] = useState('');

  useEffect(() => {
    getFilters().then(setLocal);
  }, []);

  function update(partial: Partial<ResearchFilters>) {
    const next = { ...filters, ...partial };
    setLocal(next);
    setFilters(next);
  }

  async function research() {
    setStatus('Reading page...');
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    let items: CollectedItem[];
    try {
      ({ items } = await chrome.tabs.sendMessage(tab.id!, { type: 'SCAN_PAGE', payload: filters }));
    } catch {
      setStatus('Open a Pinterest tab (reload it once after installing), then try again.');
      return;
    }
    await sendMessage({ type: 'COLLECT_ITEMS', payload: items });
    const count = (type: string) => items.filter((i) => i.type === type).length;
    setStatus(`Found ${count('keyword')} keywords, ${count('pin')} pins, ${count('board')} boards`);
    onCollected();
  }

  return (
    <div className="mt-4 space-y-2">
      <input
        value={filters.include}
        onChange={(e) => update({ include: e.target.value })}
        placeholder="Must include (comma separated)"
        className="w-full rounded-md border px-2 py-1.5 text-xs"
        style={inputStyle}
      />
      <input
        value={filters.exclude}
        onChange={(e) => update({ exclude: e.target.value })}
        placeholder="Exclude words (comma separated)"
        className="w-full rounded-md border px-2 py-1.5 text-xs"
        style={inputStyle}
      />
      <label className="flex items-center justify-between text-xs">
        <span>Minimum pins on a board</span>
        <input
          type="number"
          min={0}
          value={filters.minBoardPins}
          onChange={(e) => update({ minBoardPins: Math.max(0, Number(e.target.value) || 0) })}
          className="w-20 rounded-md border px-2 py-1 text-xs"
          style={inputStyle}
        />
      </label>
      <div className="flex justify-between text-xs">
        {(['keywords', 'pins', 'boards'] as const).map((key) => (
          <label key={key} className="flex items-center gap-1 capitalize">
            <input type="checkbox" checked={filters[key]} onChange={(e) => update({ [key]: e.target.checked })} />
            {key}
          </label>
        ))}
      </div>
      <button
        onClick={research}
        disabled={disabled}
        className="w-full rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        style={{ background: 'var(--pe-primary)' }}
      >
        Research this page
      </button>
      <p className="text-center text-xs" style={{ color: 'var(--pe-text-secondary)' }}>
        {disabled ? 'Choose a campaign first' : status}
      </p>
    </div>
  );
}
