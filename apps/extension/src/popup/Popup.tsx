import React, { useState, useEffect } from 'react';
import { sendMessage } from '../shared/messages';
import { ResearchPanel } from './ResearchPanel';
import type { ExtensionState, PublishQueueItem } from '../shared/storage';

interface Campaign {
  id: number;
  name: string;
  primaryKeyword: string;
  status: string;
}

type Tab = 'collect' | 'publish';

export function Popup() {
  const [state, setState] = useState<ExtensionState | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState('');
  const [tab, setTab] = useState<Tab>('collect');
  const [queue, setQueue] = useState<PublishQueueItem[]>([]);
  const [queueLoading, setQueueLoading] = useState(false);

  useEffect(() => {
    loadState();
  }, []);

  async function loadState() {
    const res = await sendMessage({ type: 'GET_STATE' });
    if (res.success) {
      setState(res.data);
      if (res.data.isAuthenticated) {
        loadCampaigns();
      }
    }
  }

  async function loadCampaigns() {
    const res = await sendMessage({ type: 'GET_CAMPAIGNS' });
    if (res.success) setCampaigns(res.data || []);
  }

  async function loadQueue() {
    setQueueLoading(true);
    const res = await sendMessage({ type: 'GET_PUBLISH_QUEUE' });
    if (res.success) setQueue(res.data || []);
    setQueueLoading(false);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    const res = await sendMessage({ type: 'LOGIN', payload: loginForm });
    if (res.success) {
      await loadState();
    } else {
      setLoginError(res.error || 'Login failed');
    }
  }

  async function handleLogout() {
    await sendMessage({ type: 'LOGOUT' });
    setState(null);
    setCampaigns([]);
    await loadState();
  }

  async function handleSelectCampaign(campaign: Campaign) {
    await sendMessage({
      type: 'SET_CAMPAIGN',
      payload: { id: campaign.id, name: campaign.name },
    });
    setState((prev) =>
      prev
        ? { ...prev, activeCampaignId: campaign.id, activeCampaignName: campaign.name }
        : prev,
    );
  }

  async function handleSync() {
    setSyncing(true);
    setSyncResult('');
    const res = await sendMessage({ type: 'SYNC_ITEMS' });
    setSyncing(false);
    if (res.success) {
      setSyncResult(`Saved ${res.data?.synced ?? 0} new items, ${res.data?.keywords ?? 0} keywords`);
      await loadState();
    } else {
      setSyncResult(res.error || 'Sync failed');
    }
  }

  async function startPublishing() {
    const res = await sendMessage({ type: 'START_PUBLISHING_SESSION' });
    if (res.success) {
      await loadState();
      const nextRes = await sendMessage({ type: 'GET_NEXT_PUBLISH_ITEM' });
      if (nextRes.success && nextRes.data) {
        chrome.tabs.create({ url: 'https://www.pinterest.com/pin-creation-tool/' });
      }
    }
  }

  async function stopPublishing() {
    await sendMessage({ type: 'STOP_PUBLISHING_SESSION' });
    await loadState();
  }

  useEffect(() => {
    if (tab === 'publish' && state?.isAuthenticated) {
      loadQueue();
    }
  }, [tab, state?.isAuthenticated]);

  if (!state) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <Spinner />
      </div>
    );
  }

  if (!state.isAuthenticated) {
    return (
      <div className="p-4">
        <Header />
        <form onSubmit={handleLogin} className="mt-4 space-y-3">
          <div>
            <label
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--pe-text-secondary)' }}
            >
              Email
            </label>
            <input
              type="email"
              required
              value={loginForm.email}
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
              style={{
                borderColor: 'var(--pe-border)',
                background: 'var(--pe-surface)',
                color: 'var(--pe-text)',
              }}
            />
          </div>
          <div>
            <label
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--pe-text-secondary)' }}
            >
              Password
            </label>
            <input
              type="password"
              required
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
              style={{
                borderColor: 'var(--pe-border)',
                background: 'var(--pe-surface)',
                color: 'var(--pe-text)',
              }}
            />
          </div>
          {loginError && (
            <p className="text-xs" style={{ color: 'var(--pe-primary)' }}>
              {loginError}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-md px-4 py-2 text-sm font-medium text-white"
            style={{ background: 'var(--pe-primary)' }}
          >
            Sign In
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="p-4">
      <Header onLogout={handleLogout} />

      {/* Tabs */}
      <div
        className="mt-3 flex rounded-md border"
        style={{ borderColor: 'var(--pe-border)' }}
      >
        <button
          onClick={() => setTab('collect')}
          className="flex-1 px-3 py-1.5 text-xs font-medium"
          style={{
            background: tab === 'collect' ? 'var(--pe-primary)' : 'transparent',
            color: tab === 'collect' ? '#fff' : 'var(--pe-text-secondary)',
            borderRadius: tab === 'collect' ? '5px' : '0',
          }}
        >
          Collect
        </button>
        <button
          onClick={() => setTab('publish')}
          className="flex-1 px-3 py-1.5 text-xs font-medium"
          style={{
            background: tab === 'publish' ? 'var(--pe-primary)' : 'transparent',
            color: tab === 'publish' ? '#fff' : 'var(--pe-text-secondary)',
            borderRadius: tab === 'publish' ? '5px' : '0',
          }}
        >
          Publish
        </button>
      </div>

      {tab === 'collect' && (
        <>
          {/* Connection Status */}
          <div
            className="mt-3 flex items-center gap-2 rounded-md p-2 text-xs"
            style={{ background: 'var(--pe-surface)' }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: 'var(--pe-success)' }}
            />
            <span style={{ color: 'var(--pe-text-secondary)' }}>Connected</span>
            <span className="ml-auto font-medium">{state.collectedCount} items</span>
          </div>

          {/* Campaign Selector */}
          <div className="mt-4">
            <h3
              className="text-xs font-medium"
              style={{ color: 'var(--pe-text-secondary)' }}
            >
              Active Campaign
            </h3>
            {state.activeCampaignId ? (
              <div
                className="mt-1 flex items-center justify-between rounded-md border p-2"
                style={{ borderColor: 'var(--pe-border)' }}
              >
                <span className="text-sm font-medium">{state.activeCampaignName}</span>
                <button
                  onClick={() =>
                    setState((prev) =>
                      prev
                        ? {
                            ...prev,
                            activeCampaignId: null,
                            activeCampaignName: null,
                          }
                        : prev,
                    )
                  }
                  className="text-xs"
                  style={{ color: 'var(--pe-text-secondary)' }}
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="mt-1 max-h-48 space-y-1 overflow-y-auto">
                {campaigns.length === 0 ? (
                  <p
                    className="py-4 text-center text-xs"
                    style={{ color: 'var(--pe-text-secondary)' }}
                  >
                    No campaigns found
                  </p>
                ) : (
                  campaigns.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleSelectCampaign(c)}
                      className="w-full rounded-md border p-2 text-left text-sm hover:bg-opacity-50"
                      style={{ borderColor: 'var(--pe-border)' }}
                    >
                      <span className="font-medium">{c.name}</span>
                      <span
                        className="ml-2 text-xs"
                        style={{ color: 'var(--pe-text-secondary)' }}
                      >
                        {c.primaryKeyword}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <ResearchPanel disabled={!state.activeCampaignId} onCollected={loadState} />

          {/* Sync Button */}
          {state.collectedCount > 0 && (
            <div className="mt-4">
              <button
                onClick={handleSync}
                disabled={syncing}
                className="w-full rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                style={{ background: 'var(--pe-primary)' }}
              >
                {syncing ? 'Syncing...' : `Save ${state.collectedCount} items to tool`}
              </button>
            </div>
          )}
          {syncResult && (
            <p className="mt-1 text-center text-xs" style={{ color: 'var(--pe-text-secondary)' }}>
              {syncResult}
            </p>
          )}

          {/* Instructions */}
          <div
            className="mt-4 rounded-md p-3"
            style={{ background: 'var(--pe-surface)' }}
          >
            <h3 className="text-xs font-medium">How to collect</h3>
            <ul
              className="mt-1 space-y-1 text-xs"
              style={{ color: 'var(--pe-text-secondary)' }}
            >
              <li>Search a keyword on Pinterest, then press Research this page</li>
              <li>Scroll and press it again for more; PE buttons save single items</li>
              <li>Press Save to send everything to your campaign</li>
            </ul>
          </div>
        </>
      )}

      {tab === 'publish' && (
        <div className="mt-3">
          {/* Publishing Status */}
          {state.isPublishing && state.publishingProgress && (
            <div
              className="mb-3 rounded-md p-3"
              style={{ background: 'var(--pe-surface)' }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Publishing in progress</span>
                <span style={{ color: 'var(--pe-text-secondary)' }}>
                  {state.publishingProgress.current}/{state.publishingProgress.total}
                </span>
              </div>
              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                style={{ background: 'var(--pe-border)' }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    background: 'var(--pe-success)',
                    width: `${
                      state.publishingProgress.total > 0
                        ? (state.publishingProgress.current /
                            state.publishingProgress.total) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <button
                onClick={stopPublishing}
                className="mt-2 w-full rounded-md border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--pe-border)' }}
              >
                Stop Publishing
              </button>
            </div>
          )}

          {/* Queue */}
          {queueLoading ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : queue.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-xs" style={{ color: 'var(--pe-text-secondary)' }}>
                No pins in the publishing queue
              </p>
              <p
                className="mt-1 text-xs"
                style={{ color: 'var(--pe-text-secondary)' }}
              >
                Schedule pins from the web dashboard
              </p>
            </div>
          ) : (
            <>
              {!state.isPublishing && (
                <button
                  onClick={startPublishing}
                  className="mb-3 w-full rounded-md px-4 py-2 text-sm font-medium text-white"
                  style={{ background: 'var(--pe-primary)' }}
                >
                  Start Publishing ({queue.filter((i) => i.status === 'queued' || i.status === 'scheduled').length} pins)
                </button>
              )}
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-md border p-2"
                    style={{ borderColor: 'var(--pe-border)' }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="truncate text-xs font-medium" style={{ maxWidth: '180px' }}>
                        {item.title || `Pin #${item.pinId}`}
                      </span>
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                        style={{
                          background:
                            item.status === 'published'
                              ? 'var(--pe-success)'
                              : item.status === 'failed'
                                ? '#ef4444'
                                : 'var(--pe-border)',
                          color:
                            item.status === 'published' || item.status === 'failed'
                              ? '#fff'
                              : 'var(--pe-text-secondary)',
                        }}
                      >
                        {item.status}
                      </span>
                    </div>
                    {item.boardName && (
                      <p
                        className="mt-0.5 text-[10px]"
                        style={{ color: 'var(--pe-text-secondary)' }}
                      >
                        Board: {item.boardName}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Refresh */}
          <button
            onClick={loadQueue}
            className="mt-3 w-full rounded-md border px-3 py-1.5 text-xs"
            style={{ borderColor: 'var(--pe-border)' }}
          >
            Refresh Queue
          </button>
        </div>
      )}
    </div>
  );
}

function Header({ onLogout }: { onLogout?: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold text-white"
          style={{ background: 'var(--pe-primary)' }}
        >
          PE
        </div>
        <span className="text-sm font-semibold">Pinterest Engine</span>
      </div>
      {onLogout && (
        <button
          onClick={onLogout}
          className="text-xs"
          style={{ color: 'var(--pe-text-secondary)' }}
        >
          Sign Out
        </button>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <div
      className="h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"
      style={{ borderColor: 'var(--pe-primary)', borderTopColor: 'transparent' }}
    />
  );
}
