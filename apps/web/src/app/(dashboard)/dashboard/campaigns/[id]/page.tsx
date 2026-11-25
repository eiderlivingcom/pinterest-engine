'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  ArrowLeft,
  Play,
  Pause,
  CheckCircle,
  Archive,
  Copy,
  Trash2,
  Settings,
  Search,
  Image,
  FileText,
  Calendar,
  BarChart3,
  Zap,
  RefreshCw,
  Filter,
  TrendingUp,
  Target,
  Plus,
  X,
  Link2,
} from 'lucide-react';
import Link from 'next/link';

interface KeywordItem {
  id: number;
  keyword: string;
  source: string;
  intent: string | null;
  relevanceScore: number | null;
  opportunityScore: number | null;
  isPrimary: boolean;
  isQualified: boolean;
  firstSeenAt: string;
}

interface KeywordStats {
  total: number;
  qualified: number;
  runs: number;
  bySource: { source: string; count: number }[];
  byIntent: { intent: string | null; count: number }[];
}

interface ResearchRun {
  id: number;
  runType: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  keywordsFound: number | null;
  keywordsQualified: number | null;
  taskCount: number;
}

const SOURCE_LABELS: Record<string, string> = {
  planner: 'Planner',
  autocomplete: 'Autocomplete',
  pin_content: 'Pin Research',
  board: 'Board Discovery',
  ai_generated: 'AI Expansion',
  quality_matching: 'Quality',
  manual: 'Manual',
  extension: 'Extension',
};

const INTENT_COLORS: Record<string, string> = {
  product: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  commercial: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  informational: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  inspirational: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  seasonal: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
  audience: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  problem: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

interface CampaignDetail {
  id: number;
  name: string;
  primaryKeyword: string;
  destinationUrl: string;
  description: string | null;
  pinCountRequested: number;
  status: string;
  autopilotEnabled: boolean;
  autopilotConfig: any;
  pinterestAccountId: number | null;
  driveFolderId: string | null;
  createdAt: string;
  updatedAt: string;
  counts: {
    keywords: number;
    images: number;
    pins: number;
    researchRuns: number;
  };
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  active: 'bg-success/15 text-success',
  paused: 'bg-warning/15 text-warning',
  completed: 'bg-primary/15 text-primary',
  archived: 'bg-muted text-muted-foreground',
};

const TABS = [
  { key: 'overview', label: 'Overview', icon: BarChart3 },
  { key: 'research', label: 'Keywords', icon: Search },
  { key: 'prompts', label: 'Prompts', icon: FileText },
  { key: 'images', label: 'Images', icon: Image },
  { key: 'publishing', label: 'Publishing', icon: Calendar },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', primaryKeyword: '', destinationUrl: '', description: '', pinCountRequested: 30, autopilotEnabled: false });

  const { data: campaign, isLoading } = useQuery<CampaignDetail>({
    queryKey: ['campaign', id],
    queryFn: () => api.get(`/campaigns/${id}`),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => api.patch(`/campaigns/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['campaign', id] }),
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put(`/campaigns/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign', id] });
      setIsEditing(false);
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: () => api.post<any>(`/campaigns/${id}/duplicate`),
    onSuccess: (result: any) => router.push(`/dashboard/campaigns/${result.id}`),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/campaigns/${id}`),
    onSuccess: () => router.push('/dashboard/campaigns'),
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!campaign) return null;

  function startEdit() {
    if (!campaign) return;
    setEditForm({
      name: campaign.name,
      primaryKeyword: campaign.primaryKeyword,
      destinationUrl: campaign.destinationUrl,
      description: campaign.description ?? '',
      pinCountRequested: campaign.pinCountRequested,
      autopilotEnabled: campaign.autopilotEnabled,
    });
    setIsEditing(true);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <Link href="/dashboard/campaigns" className="mt-1 rounded p-1 hover:bg-muted">
            <ArrowLeft className="h-5 w-5 text-muted-foreground" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold">{campaign.name}</h1>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_COLORS[campaign.status] ?? ''}`}>
                {campaign.status}
              </span>
              {campaign.autopilotEnabled && (
                <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  <Zap className="h-3 w-3" /> Autopilot
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {campaign.primaryKeyword} &middot; {campaign.pinCountRequested} pins
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {campaign.status === 'draft' && (
            <button onClick={() => statusMutation.mutate('active')} className="flex items-center gap-1.5 rounded-md bg-success/15 px-3 py-1.5 text-sm font-medium text-success hover:bg-success/25">
              <Play className="h-3.5 w-3.5" /> Activate
            </button>
          )}
          {campaign.status === 'active' && (
            <button onClick={() => statusMutation.mutate('paused')} className="flex items-center gap-1.5 rounded-md bg-warning/15 px-3 py-1.5 text-sm font-medium text-warning hover:bg-warning/25">
              <Pause className="h-3.5 w-3.5" /> Pause
            </button>
          )}
          {campaign.status === 'paused' && (
            <button onClick={() => statusMutation.mutate('active')} className="flex items-center gap-1.5 rounded-md bg-success/15 px-3 py-1.5 text-sm font-medium text-success hover:bg-success/25">
              <Play className="h-3.5 w-3.5" /> Resume
            </button>
          )}
          <button onClick={() => duplicateMutation.mutate()} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Duplicate">
            <Copy className="h-4 w-4" />
          </button>
          <button
            onClick={() => { if (confirm('Delete this campaign?')) deleteMutation.mutate(); }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Keywords', value: campaign.counts.keywords },
          { label: 'Research Runs', value: campaign.counts.researchRuns },
          { label: 'Images', value: campaign.counts.images },
          { label: 'Pins', value: campaign.counts.pins },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-6">
            <h3 className="text-sm font-medium">Campaign Details</h3>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Primary Keyword</dt>
                <dd className="mt-0.5 font-medium">{campaign.primaryKeyword}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Destination URL</dt>
                <dd className="mt-0.5">
                  <a href={campaign.destinationUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    {campaign.destinationUrl}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Pins Requested</dt>
                <dd className="mt-0.5 font-medium">{campaign.pinCountRequested}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Created</dt>
                <dd className="mt-0.5">{new Date(campaign.createdAt).toLocaleDateString()}</dd>
              </div>
              {campaign.description && (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Description</dt>
                  <dd className="mt-0.5">{campaign.description}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'settings' && !isEditing && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-6">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-medium">Campaign Settings</h3>
              <button onClick={startEdit} className="rounded-md bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted border border-border">
                Edit
              </button>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium">{campaign.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Primary Keyword</dt>
                <dd>{campaign.primaryKeyword}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Destination URL</dt>
                <dd className="max-w-xs truncate">{campaign.destinationUrl}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Pin Count</dt>
                <dd>{campaign.pinCountRequested}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Autopilot</dt>
                <dd>{campaign.autopilotEnabled ? 'Enabled' : 'Disabled'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Pinterest Account</dt>
                <dd className="text-muted-foreground">{campaign.pinterestAccountId ?? 'Not connected'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Drive Folder</dt>
                <dd className="text-muted-foreground">{campaign.driveFolderId ?? 'Not connected'}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'settings' && isEditing && (
        <form
          onSubmit={(e) => { e.preventDefault(); updateMutation.mutate(editForm); }}
          className="space-y-4 rounded-lg border border-border bg-card p-6"
        >
          <h3 className="text-sm font-medium">Edit Campaign</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Name</label>
              <input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Primary Keyword</label>
              <input type="text" value={editForm.primaryKeyword} onChange={(e) => setEditForm({ ...editForm, primaryKeyword: e.target.value })} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-sm font-medium">Destination URL</label>
              <input type="url" value={editForm.destinationUrl} onChange={(e) => setEditForm({ ...editForm, destinationUrl: e.target.value })} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-sm font-medium">Description</label>
              <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={3} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Pin Count</label>
              <input type="number" min={1} max={500} value={editForm.pinCountRequested} onChange={(e) => setEditForm({ ...editForm, pinCountRequested: parseInt(e.target.value) || 30 })} className="w-32 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
            </div>
            <div className="flex items-center gap-3">
              <button type="button" role="switch" aria-checked={editForm.autopilotEnabled} onClick={() => setEditForm({ ...editForm, autopilotEnabled: !editForm.autopilotEnabled })} className={`relative h-6 w-11 rounded-full transition-colors ${editForm.autopilotEnabled ? 'bg-primary' : 'bg-muted'}`}>
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${editForm.autopilotEnabled ? 'translate-x-5' : ''}`} />
              </button>
              <span className="text-sm font-medium">Autopilot</span>
            </div>
          </div>
          <div className="flex items-center gap-3 border-t border-border pt-4">
            <button type="submit" disabled={updateMutation.isPending} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" onClick={() => setIsEditing(false)} className="rounded-md px-4 py-2 text-sm text-muted-foreground hover:text-foreground">
              Cancel
            </button>
          </div>
        </form>
      )}

      {activeTab === 'research' && <ResearchTab campaignId={Number(id)} />}
      {activeTab === 'prompts' && <PromptsTab campaignId={Number(id)} />}

      {activeTab !== 'overview' && activeTab !== 'settings' && activeTab !== 'research' && activeTab !== 'prompts' && (
        <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border">
          <p className="text-sm text-muted-foreground">
            {TABS.find((t) => t.key === activeTab)?.label} content will be added in a later phase
          </p>
        </div>
      )}
    </div>
  );
}

function ResearchTab({ campaignId }: { campaignId: number }) {
  const queryClient = useQueryClient();
  const [qualifiedFilter, setQualifiedFilter] = useState<boolean | undefined>(undefined);

  const { data: stats } = useQuery<KeywordStats>({
    queryKey: ['research-stats', campaignId],
    queryFn: () => api.get(`/campaigns/${campaignId}/research/stats`),
  });

  const { data: keywords, isLoading: kwLoading } = useQuery<KeywordItem[]>({
    queryKey: ['research-keywords', campaignId, qualifiedFilter],
    queryFn: () => {
      const params = qualifiedFilter !== undefined ? `?qualified=${qualifiedFilter}` : '';
      return api.get(`/campaigns/${campaignId}/research/keywords${params}`);
    },
  });

  const { data: runs } = useQuery<ResearchRun[]>({
    queryKey: ['research-runs', campaignId],
    queryFn: () => api.get(`/campaigns/${campaignId}/research/runs`),
  });

  const startResearch = useMutation({
    mutationFn: (runType: string) =>
      api.post(`/campaigns/${campaignId}/research`, { runType }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['research-runs', campaignId] });
      queryClient.invalidateQueries({ queryKey: ['research-stats', campaignId] });
      queryClient.invalidateQueries({ queryKey: ['research-keywords', campaignId] });
      queryClient.invalidateQueries({ queryKey: ['campaign', String(campaignId)] });
    },
  });

  const isRunning = runs?.some((r) => r.status === 'running');

  return (
    <div className="space-y-6">
      {/* Stats + Action Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">
              <span className="font-semibold">{stats?.qualified ?? 0}</span>
              <span className="text-muted-foreground"> / {stats?.total ?? 0} qualified</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">
              <span className="font-semibold">{stats?.runs ?? 0}</span>
              <span className="text-muted-foreground"> runs</span>
            </span>
          </div>
        </div>

        <button
          onClick={() => startResearch.mutate('full')}
          disabled={startResearch.isPending || isRunning}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isRunning ? 'animate-spin' : ''}`} />
          {isRunning ? 'Running...' : 'Run Research'}
        </button>
      </div>

      {/* Source & Intent Breakdown */}
      {stats && (stats.bySource.length > 0 || stats.byIntent.length > 0) && (
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">By Source</h4>
            <div className="space-y-2">
              {stats.bySource.map((s) => (
                <div key={s.source} className="flex items-center justify-between text-sm">
                  <span>{SOURCE_LABELS[s.source] ?? s.source}</span>
                  <span className="font-medium">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">By Intent</h4>
            <div className="space-y-2">
              {stats.byIntent.map((i) => (
                <div key={i.intent ?? 'unknown'} className="flex items-center justify-between text-sm">
                  <span className={`rounded px-1.5 py-0.5 text-xs ${INTENT_COLORS[i.intent ?? ''] ?? 'bg-muted text-muted-foreground'}`}>
                    {i.intent ?? 'unclassified'}
                  </span>
                  <span className="font-medium">{i.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        {[
          { label: 'All', value: undefined },
          { label: 'Qualified', value: true },
          { label: 'Unqualified', value: false },
        ].map((f) => (
          <button
            key={f.label}
            onClick={() => setQualifiedFilter(f.value)}
            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              qualifiedFilter === f.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Keywords Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Keyword</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Source</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Intent</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Relevance</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Opportunity</th>
              <th className="px-4 py-3 text-center font-medium text-muted-foreground">Qualified</th>
            </tr>
          </thead>
          <tbody>
            {kwLoading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading keywords...</td></tr>
            ) : !keywords?.length ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No keywords yet. Run research to discover keywords.</td></tr>
            ) : (
              keywords.map((kw) => (
                <tr key={kw.id} className="border-b border-border last:border-b-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5 font-medium">{kw.keyword}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{SOURCE_LABELS[kw.source] ?? kw.source}</td>
                  <td className="px-4 py-2.5">
                    {kw.intent ? (
                      <span className={`rounded px-1.5 py-0.5 text-xs ${INTENT_COLORS[kw.intent] ?? 'bg-muted text-muted-foreground'}`}>
                        {kw.intent}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">--</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">
                    {kw.relevanceScore != null ? `${Math.round(kw.relevanceScore * 100)}%` : '--'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">
                    {kw.opportunityScore != null ? `${Math.round(kw.opportunityScore * 100)}%` : '--'}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={`inline-block h-2 w-2 rounded-full ${kw.isQualified ? 'bg-success' : 'bg-muted-foreground/30'}`} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Recent Runs */}
      {runs && runs.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">Research Runs</h4>
          <div className="space-y-2">
            {runs.map((r) => (
              <div key={r.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className={`inline-block h-2 w-2 rounded-full ${
                    r.status === 'completed' ? 'bg-success' :
                    r.status === 'running' ? 'bg-primary animate-pulse' :
                    r.status === 'failed' ? 'bg-destructive' : 'bg-muted-foreground'
                  }`} />
                  <span className="capitalize">{r.runType}</span>
                  <span className="text-muted-foreground">{new Date(r.startedAt).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <span>{r.keywordsFound ?? 0} found</span>
                  <span>{r.keywordsQualified ?? 0} qualified</span>
                  <span>{r.taskCount} tasks</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface CampaignPromptItem {
  assignmentId: number;
  sortOrder: number;
  id: number;
  name: string;
  promptText: string;
  aiProvider: string;
  model: string;
  aspectRatio: string;
  isActive: boolean;
  version: number;
  referenceCount: number;
  campaignCount: number;
}

interface AvailablePrompt {
  id: number;
  name: string;
  aiProvider: string;
  model: string;
  aspectRatio: string;
  category: string | null;
  isActive: boolean;
  version: number;
  referenceCount: number;
  campaignCount: number;
}

function PromptsTab({ campaignId }: { campaignId: number }) {
  const queryClient = useQueryClient();
  const [showSelector, setShowSelector] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const { data: assigned = [], isLoading } = useQuery<CampaignPromptItem[]>({
    queryKey: ['campaign-prompts', campaignId],
    queryFn: () => api.get(`/campaigns/${campaignId}/prompts`),
  });

  const { data: allPrompts = [] } = useQuery<AvailablePrompt[]>({
    queryKey: ['prompts-all'],
    queryFn: () => api.get('/prompts?activeOnly=true'),
    enabled: showSelector,
  });

  const assignMutation = useMutation({
    mutationFn: (promptIds: number[]) =>
      api.post(`/campaigns/${campaignId}/prompts`, { promptIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign-prompts', campaignId] });
      setShowSelector(false);
      setSelectedIds([]);
    },
  });

  const unassignMutation = useMutation({
    mutationFn: (promptId: number) =>
      api.delete(`/campaigns/${campaignId}/prompts/${promptId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign-prompts', campaignId] });
    },
  });

  const assignedIds = new Set(assigned.map((a) => a.id));
  const available = allPrompts.filter((p) => !assignedIds.has(p.id));

  function toggleSelect(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium">
            Assigned Prompts ({assigned.length})
          </h3>
          <p className="text-xs text-muted-foreground">
            Prompts used to generate images for this campaign
          </p>
        </div>
        <button
          onClick={() => { setShowSelector(true); setSelectedIds([]); }}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Assign Prompts
        </button>
      </div>

      {/* Selector Modal */}
      {showSelector && (
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium">Select prompts to assign</h4>
            <button onClick={() => setShowSelector(false)} className="rounded p-1 hover:bg-muted">
              <X className="h-4 w-4" />
            </button>
          </div>
          {available.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              {allPrompts.length === 0
                ? 'No prompt templates yet. Create one in the Prompt Studio first.'
                : 'All active prompts are already assigned to this campaign.'}
            </p>
          ) : (
            <>
              <div className="max-h-60 overflow-y-auto space-y-1">
                {available.map((p) => (
                  <label
                    key={p.id}
                    className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleSelect(p.id)}
                      className="rounded border-border"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.aiProvider} / {p.model} / {p.aspectRatio}
                        {p.category && ` / ${p.category}`}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">v{p.version}</span>
                  </label>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => assignMutation.mutate(selectedIds)}
                  disabled={selectedIds.length === 0 || assignMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  Assign {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
                </button>
                <button
                  onClick={() => setShowSelector(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted"
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Assigned List */}
      {isLoading ? (
        <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
          Loading prompts...
        </div>
      ) : assigned.length === 0 ? (
        <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border">
          <FileText className="h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No prompts assigned to this campaign</p>
        </div>
      ) : (
        <div className="space-y-2">
          {assigned.map((p) => (
            <div key={p.assignmentId} className="flex items-start gap-3 rounded-lg border border-border bg-card p-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Link href={`/dashboard/prompts`} className="text-sm font-medium hover:underline">
                    {p.name}
                  </Link>
                  <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs">
                    v{p.version}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                  {p.promptText}
                </p>
                <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{p.aiProvider} / {p.model}</span>
                  <span>{p.aspectRatio}</span>
                  {p.referenceCount > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Image className="h-3 w-3" /> {p.referenceCount} refs
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => unassignMutation.mutate(p.id)}
                className="rounded p-1 hover:bg-muted" title="Remove from campaign"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
