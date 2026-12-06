'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import {
  Settings,
  Loader2,
  AlertCircle,
  Save,
  CheckCircle2,
  Building,
  User,
  Shield,
  Bell,
} from 'lucide-react';

interface Workspace {
  id: number;
  name: string;
  slug: string;
  pinterestAccountLimit: number;
  monthlyPinLimit: number;
  createdAt: string;
}

interface UserProfile {
  id: number;
  email: string;
  name: string;
}

export default function SettingsPage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tab, setTab] = useState<'workspace' | 'profile' | 'security' | 'notifications'>('workspace');
  const [wsForm, setWsForm] = useState({ name: '', pinterestAccountLimit: 5, monthlyPinLimit: 1000 });

  useEffect(() => {
    const load = async () => {
      try {
        const workspaces = await api.get<Workspace[]>('/workspaces');
        if (workspaces.length > 0) {
          const ws = workspaces[0];
          setWorkspace(ws);
          setWsForm({
            name: ws.name,
            pinterestAccountLimit: ws.pinterestAccountLimit || 5,
            monthlyPinLimit: ws.monthlyPinLimit || 1000,
          });
        }
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const saveWorkspace = async () => {
    if (!workspace) return;
    setSaving(true); setError(''); setSuccess('');
    try {
      const updated = await api.put<Workspace>(`/workspaces/${workspace.id}`, wsForm);
      setWorkspace(updated);
      setSuccess('Workspace settings saved');
      setTimeout(() => setSuccess(''), 3000);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { key: 'workspace' as const, label: 'Workspace', icon: Building },
    { key: 'profile' as const, label: 'Profile', icon: User },
    { key: 'security' as const, label: 'Security', icon: Shield },
    { key: 'notifications' as const, label: 'Notifications', icon: Bell },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Workspace and application settings</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />{error}
          <button onClick={() => setError('')} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />{success}
        </div>
      )}

      <div className="flex gap-1 border-b border-border">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium ${tab === t.key ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : tab === 'workspace' ? (
        <div className="max-w-lg space-y-4">
          <div className="rounded-lg border border-border p-4 space-y-4">
            <h3 className="text-sm font-medium">Workspace Details</h3>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Workspace Name</label>
              <input type="text" value={wsForm.name} onChange={(e) => setWsForm({ ...wsForm, name: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Pinterest Account Limit</label>
              <input type="number" min={1} max={50} value={wsForm.pinterestAccountLimit} onChange={(e) => setWsForm({ ...wsForm, pinterestAccountLimit: parseInt(e.target.value, 10) || 5 })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Monthly Pin Limit</label>
              <input type="number" min={1} max={100000} value={wsForm.monthlyPinLimit} onChange={(e) => setWsForm({ ...wsForm, monthlyPinLimit: parseInt(e.target.value, 10) || 1000 })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <button onClick={saveWorkspace} disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Changes
            </button>
          </div>

          {workspace && (
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-medium">Workspace Info</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">ID</span><span className="font-mono">{workspace.id}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Slug</span><span className="font-mono">{workspace.slug}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Created</span><span>{new Date(workspace.createdAt).toLocaleDateString()}</span></div>
              </div>
            </div>
          )}
        </div>
      ) : tab === 'profile' ? (
        <div className="max-w-lg rounded-lg border border-border p-4">
          <h3 className="mb-3 text-sm font-medium">Profile Settings</h3>
          <p className="text-sm text-muted-foreground">Profile management coming soon. Use the account endpoints to update your name and email.</p>
        </div>
      ) : tab === 'security' ? (
        <div className="max-w-lg space-y-4">
          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-3 text-sm font-medium">Authentication</h3>
            <p className="text-sm text-muted-foreground">JWT-based authentication is active. Sessions expire after the configured token lifetime.</p>
          </div>
          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-3 text-sm font-medium">Rate Limiting</h3>
            <p className="text-sm text-muted-foreground">API rate limiting is set to 100 requests per minute. Contact support to adjust limits.</p>
          </div>
        </div>
      ) : (
        <div className="max-w-lg rounded-lg border border-border p-4">
          <h3 className="mb-3 text-sm font-medium">Notification Preferences</h3>
          <p className="text-sm text-muted-foreground">Email and in-app notifications will be configurable in a future update.</p>
        </div>
      )}
    </div>
  );
}
