import React, { useState, useEffect } from 'react';
import { sendMessage } from '../shared/messages';
import type { ExtensionState } from '../shared/storage';

interface Campaign {
  id: number;
  name: string;
  primaryKeyword: string;
  status: string;
}

export function Popup() {
  const [state, setState] = useState<ExtensionState | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState('');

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
    setState((prev) => prev ? { ...prev, activeCampaignId: campaign.id, activeCampaignName: campaign.name } : prev);
  }

  async function handleSync() {
    setSyncing(true);
    setSyncResult('');
    const res = await sendMessage({ type: 'SYNC_ITEMS' });
    setSyncing(false);
    if (res.success) {
      setSyncResult(`Synced ${res.data?.synced ?? 0} items`);
      await loadState();
    } else {
      setSyncResult(res.error || 'Sync failed');
    }
  }

  if (!state) {
    return <div className="flex h-full items-center justify-center p-6"><Spinner /></div>;
  }

  if (!state.isAuthenticated) {
    return (
      <div className="p-4">
        <Header />
        <form onSubmit={handleLogin} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--pe-text-secondary)' }}>Email</label>
            <input
              type="email"
              required
              value={loginForm.email}
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
              style={{ borderColor: 'var(--pe-border)', background: 'var(--pe-surface)', color: 'var(--pe-text)' }}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--pe-text-secondary)' }}>Password</label>
            <input
              type="password"
              required
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
              style={{ borderColor: 'var(--pe-border)', background: 'var(--pe-surface)', color: 'var(--pe-text)' }}
            />
          </div>
          {loginError && <p className="text-xs" style={{ color: 'var(--pe-primary)' }}>{loginError}</p>}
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

      {/* Connection Status */}
      <div className="mt-3 flex items-center gap-2 rounded-md p-2 text-xs" style={{ background: 'var(--pe-surface)' }}>
        <span className="h-2 w-2 rounded-full" style={{ background: 'var(--pe-success)' }} />
        <span style={{ color: 'var(--pe-text-secondary)' }}>Connected</span>
        <span className="ml-auto font-medium">{state.collectedCount} items</span>
      </div>

      {/* Campaign Selector */}
      <div className="mt-4">
        <h3 className="text-xs font-medium" style={{ color: 'var(--pe-text-secondary)' }}>Active Campaign</h3>
        {state.activeCampaignId ? (
          <div className="mt-1 flex items-center justify-between rounded-md border p-2" style={{ borderColor: 'var(--pe-border)' }}>
            <span className="text-sm font-medium">{state.activeCampaignName}</span>
            <button
              onClick={() => setState((prev) => prev ? { ...prev, activeCampaignId: null, activeCampaignName: null } : prev)}
              className="text-xs" style={{ color: 'var(--pe-text-secondary)' }}
            >
              Change
            </button>
          </div>
        ) : (
          <div className="mt-1 max-h-48 space-y-1 overflow-y-auto">
            {campaigns.length === 0 ? (
              <p className="py-4 text-center text-xs" style={{ color: 'var(--pe-text-secondary)' }}>No campaigns found</p>
            ) : (
              campaigns.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleSelectCampaign(c)}
                  className="w-full rounded-md border p-2 text-left text-sm hover:bg-opacity-50"
                  style={{ borderColor: 'var(--pe-border)' }}
                >
                  <span className="font-medium">{c.name}</span>
                  <span className="ml-2 text-xs" style={{ color: 'var(--pe-text-secondary)' }}>{c.primaryKeyword}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Sync Button */}
      {state.collectedCount > 0 && (
        <div className="mt-4">
          <button
            onClick={handleSync}
            disabled={syncing}
            className="w-full rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            style={{ background: 'var(--pe-primary)' }}
          >
            {syncing ? 'Syncing...' : `Sync ${state.collectedCount} Items`}
          </button>
          {syncResult && <p className="mt-1 text-center text-xs" style={{ color: 'var(--pe-text-secondary)' }}>{syncResult}</p>}
        </div>
      )}

      {/* Instructions */}
      <div className="mt-4 rounded-md p-3" style={{ background: 'var(--pe-surface)' }}>
        <h3 className="text-xs font-medium">How to collect</h3>
        <ul className="mt-1 space-y-1 text-xs" style={{ color: 'var(--pe-text-secondary)' }}>
          <li>Browse Pinterest as usual</li>
          <li>Click the PE button on pins, boards, or search suggestions</li>
          <li>Items are saved locally until you sync</li>
        </ul>
      </div>
    </div>
  );
}

function Header({ onLogout }: { onLogout?: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: 'var(--pe-primary)' }}>PE</div>
        <span className="text-sm font-semibold">Pinterest Engine</span>
      </div>
      {onLogout && (
        <button onClick={onLogout} className="text-xs" style={{ color: 'var(--pe-text-secondary)' }}>
          Sign Out
        </button>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <div className="h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: 'var(--pe-primary)', borderTopColor: 'transparent' }} />
  );
}
