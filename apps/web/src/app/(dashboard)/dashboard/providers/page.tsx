'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  Cpu,
  Loader2,
  AlertCircle,
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Key,
  Bot,
} from 'lucide-react';

interface Provider {
  id: number;
  provider: string;
  apiKeyLast4: string | null;
  defaultModel: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const PROVIDERS = [
  { value: 'gemini', label: 'Google Gemini', models: ['gemini-2.0-flash', 'gemini-2.5-pro', 'gemini-2.5-flash'] },
  { value: 'openai', label: 'OpenAI', models: ['gpt-4o', 'gpt-4o-mini', 'dall-e-3'] },
];

export default function ProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [form, setForm] = useState({ provider: 'gemini', apiKey: '', defaultModel: '' });

  const loadProviders = useCallback(async () => {
    try {
      const data = await api.get<Provider[]>('/providers');
      setProviders(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProviders(); }, [loadProviders]);

  const saveProvider = async () => {
    if (!form.apiKey.trim()) { setError('API key is required'); return; }
    setSaving(true); setError('');
    try {
      await api.post('/providers', {
        provider: form.provider,
        apiKey: form.apiKey,
        ...(form.defaultModel ? { defaultModel: form.defaultModel } : {}),
      });
      setForm({ provider: 'gemini', apiKey: '', defaultModel: '' });
      setShowForm(false);
      await loadProviders();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleProvider = async (id: number) => {
    setToggling(id);
    try {
      const updated = await api.patch<Provider>(`/providers/${id}/toggle`, {});
      setProviders((prev) => prev.map((p) => (p.id === id ? { ...p, isActive: updated.isActive } : p)));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setToggling(null);
    }
  };

  const deleteProvider = async (id: number) => {
    setDeleting(id);
    try {
      await api.delete(`/providers/${id}`);
      setProviders((prev) => prev.filter((p) => p.id !== id));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDeleting(null);
    }
  };

  const selectedConfig = PROVIDERS.find((p) => p.value === form.provider);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">AI Providers</h1>
          <p className="mt-1 text-sm text-muted-foreground">Configure AI provider API keys and models</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Add Provider
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />{error}
          <button onClick={() => setError('')} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      {showForm && (
        <div className="rounded-lg border border-border p-4 space-y-3">
          <h3 className="text-sm font-medium">Add / Update Provider</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Provider</label>
              <select value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value, defaultModel: '' })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                {PROVIDERS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">API Key</label>
              <input type="password" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} placeholder="Enter API key" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Default Model</label>
              <select value={form.defaultModel} onChange={(e) => setForm({ ...form, defaultModel: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">Select model</option>
                {selectedConfig?.models.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="rounded-md border border-input px-3 py-2 text-sm hover:bg-muted">Cancel</button>
            <button onClick={saveProvider} disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Provider
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : providers.length > 0 ? (
        <div className="space-y-2">
          {providers.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg border border-border p-4">
              <div className="flex items-center gap-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${p.provider === 'gemini' ? 'bg-blue-100 dark:bg-blue-900' : 'bg-green-100 dark:bg-green-900'}`}>
                  <Bot className={`h-5 w-5 ${p.provider === 'gemini' ? 'text-blue-600 dark:text-blue-300' : 'text-green-600 dark:text-green-300'}`} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium capitalize">{PROVIDERS.find((pr) => pr.value === p.provider)?.label || p.provider}</span>
                    <span className={`rounded px-1.5 py-0.5 text-xs ${p.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Key className="h-3 w-3" />{p.apiKeyLast4 || 'No key'}</span>
                    {p.defaultModel && <span className="flex items-center gap-1"><Cpu className="h-3 w-3" />{p.defaultModel}</span>}
                    <span>Added {new Date(p.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleProvider(p.id)} disabled={toggling === p.id} className="rounded-md border border-input p-2 hover:bg-muted disabled:opacity-50">
                  {toggling === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : p.isActive ? <ToggleRight className="h-4 w-4 text-green-500" /> : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                </button>
                <button onClick={() => deleteProvider(p.id)} disabled={deleting === p.id} className="rounded-md border border-red-200 p-2 text-red-500 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950 disabled:opacity-50">
                  {deleting === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border">
          <div className="text-center">
            <Cpu className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">No AI providers configured yet.</p>
            <p className="text-xs text-muted-foreground">Add a provider to enable image generation and SEO features.</p>
          </div>
        </div>
      )}
    </div>
  );
}
