'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewCampaignPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    primaryKeyword: '',
    destinationUrl: '',
    description: '',
    pinCountRequested: 30,
    autopilotEnabled: false,
  });
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: typeof form) => api.post('/campaigns', data),
    onSuccess: (result: any) => {
      router.push(`/dashboard/campaigns/${result.id}`);
    },
    onError: (err: Error) => setError(err.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.name || !form.primaryKeyword || !form.destinationUrl) {
      setError('Name, keyword, and destination URL are required');
      return;
    }
    mutation.mutate(form);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/campaigns" className="rounded p-1 hover:bg-muted">
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </Link>
        <div>
          <h1 className="text-xl font-semibold">Create Campaign</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Set up a new Pinterest marketing campaign
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border border-border bg-card p-6">
        {error && (
          <div className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium">Campaign Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            placeholder="e.g. Summer Home Decor 2025"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Primary Keyword *</label>
          <input
            type="text"
            value={form.primaryKeyword}
            onChange={(e) => setForm({ ...form, primaryKeyword: e.target.value })}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            placeholder="e.g. modern farmhouse decor"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            The main keyword your campaign targets. Research will expand from this.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Destination URL *</label>
          <input
            type="url"
            value={form.destinationUrl}
            onChange={(e) => setForm({ ...form, destinationUrl: e.target.value })}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            placeholder="https://yoursite.com/collection"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Where pins will link to.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            placeholder="Brief description of this campaign's goals"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Number of Pins</label>
          <input
            type="number"
            min={1}
            max={500}
            value={form.pinCountRequested}
            onChange={(e) => setForm({ ...form, pinCountRequested: parseInt(e.target.value) || 30 })}
            className="w-32 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            How many pins to generate for this campaign (1-500).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={form.autopilotEnabled}
            onClick={() => setForm({ ...form, autopilotEnabled: !form.autopilotEnabled })}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              form.autopilotEnabled ? 'bg-primary' : 'bg-muted'
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                form.autopilotEnabled ? 'translate-x-5' : ''
              }`}
            />
          </button>
          <div>
            <span className="text-sm font-medium">Campaign Autopilot</span>
            <p className="text-xs text-muted-foreground">
              Automatically chain research, generation, SEO, and publishing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-border pt-5">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-md bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {mutation.isPending ? 'Creating...' : 'Create Campaign'}
          </button>
          <Link
            href="/dashboard/campaigns"
            className="rounded-md px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
