'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  Image,
  Loader2,
  AlertCircle,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  BarChart3,
} from 'lucide-react';

interface Campaign { id: number; name: string; }
interface GenerationJob {
  id: number;
  campaignId: number;
  provider: string;
  status: string;
  totalImages: number;
  completedImages: number;
  failedImages: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}
interface GenerationStats {
  totalJobs: number;
  completedJobs: number;
  runningJobs: number;
  totalImages: number;
  completedImages: number;
  failedImages: number;
}

export default function ImageLibraryPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [jobs, setJobs] = useState<GenerationJob[]>([]);
  const [stats, setStats] = useState<GenerationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'jobs' | 'stats'>('jobs');

  useEffect(() => {
    api.get<Campaign[]>('/campaigns').then((d) => {
      setCampaigns(d);
      if (d.length > 0) setSelectedId(d[0].id);
      setLoading(false);
    }).catch((e: any) => { setError(e.message); setLoading(false); });
  }, []);

  const loadData = useCallback(async () => {
    if (!selectedId) return;
    try {
      const [j, s] = await Promise.all([
        api.get<GenerationJob[]>(`/generation/campaigns/${selectedId}/jobs`),
        api.get<GenerationStats>(`/generation/campaigns/${selectedId}/stats`),
      ]);
      setJobs(j);
      setStats(s);
    } catch (e: any) { setError(e.message); }
  }, [selectedId]);

  useEffect(() => { loadData(); }, [loadData]);

  const statusColor = (s: string) => {
    switch (s) {
      case 'completed': return 'bg-green-500';
      case 'running': case 'processing': return 'bg-blue-500 animate-pulse';
      case 'failed': return 'bg-red-500';
      case 'queued': case 'pending': return 'bg-yellow-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Image Library</h1>
          <p className="mt-1 text-sm text-muted-foreground">Browse and manage AI-generated images</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={selectedId || ''} onChange={(e) => setSelectedId(e.target.value ? parseInt(e.target.value, 10) : null)} className="rounded-md border border-input bg-background px-3 py-2 text-sm">
            <option value="">Select campaign</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button onClick={() => { if (selectedId) loadData(); }} className="inline-flex items-center gap-2 rounded-md border border-input px-3 py-2 text-sm hover:bg-muted">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />{error}
          <button onClick={() => setError('')} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !selectedId ? (
        <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border">
          <div className="text-center">
            <Image className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">Select a campaign to view generated images</p>
          </div>
        </div>
      ) : (
        <>
          {stats && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              {[
                { l: 'Total Jobs', v: stats.totalJobs, i: Sparkles },
                { l: 'Completed', v: stats.completedJobs, i: CheckCircle2 },
                { l: 'Running', v: stats.runningJobs, i: Clock },
                { l: 'Total Images', v: stats.totalImages, i: Image },
                { l: 'Generated', v: stats.completedImages, i: BarChart3 },
                { l: 'Failed', v: stats.failedImages, i: XCircle },
              ].map((s) => (
                <div key={s.l} className="rounded-lg border border-border p-3">
                  <div className="flex items-center gap-2"><s.i className="h-4 w-4 text-muted-foreground" /><p className="text-xs text-muted-foreground">{s.l}</p></div>
                  <p className="mt-1 text-2xl font-semibold">{s.v}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-1 border-b border-border">
            {(['jobs', 'stats'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium capitalize ${tab === t ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                {t === 'jobs' ? `Generation Jobs (${jobs.length})` : 'Statistics'}
              </button>
            ))}
          </div>

          {tab === 'jobs' ? (
            jobs.length > 0 ? (
              <div className="space-y-2">
                {jobs.map((job) => (
                  <div key={job.id} className="rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`h-2 w-2 rounded-full ${statusColor(job.status)}`} />
                        <span className="text-sm font-medium capitalize">{job.provider}</span>
                        <span className="text-sm text-muted-foreground capitalize">{job.status}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{new Date(job.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{job.completedImages}/{job.totalImages} generated</span>
                      {job.failedImages > 0 && <span className="text-red-500">{job.failedImages} failed</span>}
                      {job.totalImages > 0 && (
                        <div className="flex-1">
                          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round((job.completedImages / job.totalImages) * 100)}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border">
                <p className="text-sm text-muted-foreground">No generation jobs yet. Start image generation from a campaign.</p>
              </div>
            )
          ) : stats ? (
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-medium">Generation Summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Completion Rate</span><span className="font-medium">{stats.totalImages > 0 ? `${Math.round((stats.completedImages / stats.totalImages) * 100)}%` : 'N/A'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Failure Rate</span><span className="font-medium">{stats.totalImages > 0 ? `${Math.round((stats.failedImages / stats.totalImages) * 100)}%` : 'N/A'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Job Success Rate</span><span className="font-medium">{stats.totalJobs > 0 ? `${Math.round((stats.completedJobs / stats.totalJobs) * 100)}%` : 'N/A'}</span></div>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
