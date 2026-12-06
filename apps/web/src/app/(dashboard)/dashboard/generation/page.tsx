'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Zap,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  Ban,
  RefreshCw,
  Image,
  DollarSign,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react';

interface Campaign {
  id: number;
  name: string;
  status: string;
  primaryKeyword: string;
}

interface GenJob {
  id: number;
  campaignId: number;
  promptId: number;
  keywordId: number | null;
  provider: string;
  model: string;
  inputParams: any;
  status: string;
  errorMessage: string | null;
  costEstimate: number | null;
  actualCost: number | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  promptName: string;
  keyword: string | null;
  image: { id: number; fileName: string; uploadStatus: string } | null;
}

interface GenStats {
  total: number;
  queued: number;
  processing: number;
  completed: number;
  failed: number;
  cancelled: number;
  totalCost: number;
}

const STATUS_CONFIG: Record<string, { icon: any; color: string; label: string }> = {
  queued: { icon: Clock, color: 'text-muted-foreground', label: 'Queued' },
  processing: { icon: Loader2, color: 'text-blue-500', label: 'Processing' },
  completed: { icon: CheckCircle, color: 'text-green-500', label: 'Completed' },
  failed: { icon: XCircle, color: 'text-red-500', label: 'Failed' },
  cancelled: { icon: Ban, color: 'text-muted-foreground', label: 'Cancelled' },
};

export default function ImageGenerationPage() {
  const queryClient = useQueryClient();
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');

  const { data: campaigns = [] } = useQuery<Campaign[]>({
    queryKey: ['campaigns'],
    queryFn: () => api.get('/campaigns'),
  });

  const { data: stats } = useQuery<GenStats>({
    queryKey: ['gen-stats', selectedCampaignId],
    queryFn: () => api.get(`/generation/campaigns/${selectedCampaignId}/stats`),
    enabled: !!selectedCampaignId,
  });

  const { data: jobs = [], isLoading: jobsLoading } = useQuery<GenJob[]>({
    queryKey: ['gen-jobs', selectedCampaignId, statusFilter],
    queryFn: () => {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      return api.get(`/generation/campaigns/${selectedCampaignId}/jobs${params}`);
    },
    enabled: !!selectedCampaignId,
    refetchInterval: stats && (stats.queued > 0 || stats.processing > 0) ? 5000 : false,
  });

  const startMutation = useMutation({
    mutationFn: (campaignId: number) =>
      api.post('/generation/start', { campaignId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gen-jobs', selectedCampaignId] });
      queryClient.invalidateQueries({ queryKey: ['gen-stats', selectedCampaignId] });
    },
  });

  const regenerateMutation = useMutation({
    mutationFn: (jobId: number) => api.post(`/generation/jobs/${jobId}/regenerate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gen-jobs', selectedCampaignId] });
      queryClient.invalidateQueries({ queryKey: ['gen-stats', selectedCampaignId] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (jobId: number) => api.post(`/generation/jobs/${jobId}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gen-jobs', selectedCampaignId] });
      queryClient.invalidateQueries({ queryKey: ['gen-stats', selectedCampaignId] });
    },
  });

  const activeCampaigns = campaigns.filter((c) => c.status !== 'archived');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Image Generation</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            AI-powered image creation for your campaigns
          </p>
        </div>
        {selectedCampaignId && (
          <button
            onClick={() => startMutation.mutate(selectedCampaignId)}
            disabled={startMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {startMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            Generate Images
          </button>
        )}
      </div>

      {/* Campaign selector */}
      <div className="flex items-center gap-3">
        <select
          value={selectedCampaignId ?? ''}
          onChange={(e) => {
            setSelectedCampaignId(e.target.value ? Number(e.target.value) : null);
            setStatusFilter('');
          }}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Select a campaign...</option>
          {activeCampaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.primaryKeyword})
            </option>
          ))}
        </select>

        {selectedCampaignId && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All statuses</option>
            <option value="queued">Queued</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        )}
      </div>

      {/* Generation result banner */}
      {startMutation.isSuccess && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300">
          <strong>{(startMutation.data as any)?.queued}</strong> generation jobs queued.
          Estimated cost: <strong>${(startMutation.data as any)?.estimatedCost?.toFixed(2)}</strong>
        </div>
      )}
      {startMutation.isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          <AlertTriangle className="mr-1 inline h-4 w-4" />
          {startMutation.error?.message}
        </div>
      )}

      {!selectedCampaignId ? (
        <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border">
          <Image className="h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">
            Select a campaign to view and manage image generation
          </p>
        </div>
      ) : (
        <>
          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-5 gap-3">
              {[
                { label: 'Total', value: stats.total, icon: Image },
                { label: 'Completed', value: stats.completed, icon: CheckCircle },
                { label: 'Processing', value: stats.queued + stats.processing, icon: Loader2 },
                { label: 'Failed', value: stats.failed, icon: XCircle },
                { label: 'Cost', value: `$${stats.totalCost.toFixed(2)}`, icon: DollarSign },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-lg border border-border bg-card p-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Icon className="h-4 w-4" />
                    <span className="text-xs">{label}</span>
                  </div>
                  <p className="mt-1 text-lg font-semibold">{value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Jobs table */}
          {jobsLoading ? (
            <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
              Loading jobs...
            </div>
          ) : jobs.length === 0 ? (
            <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border">
              <Zap className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {statusFilter ? 'No jobs match this filter' : 'No generation jobs yet. Click "Generate Images" to start.'}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Status</th>
                    <th className="px-4 py-2.5 text-left font-medium">Prompt</th>
                    <th className="px-4 py-2.5 text-left font-medium">Keyword</th>
                    <th className="px-4 py-2.5 text-left font-medium">Provider</th>
                    <th className="px-4 py-2.5 text-right font-medium">Cost</th>
                    <th className="px-4 py-2.5 text-left font-medium">Time</th>
                    <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {jobs.map((job) => {
                    const cfg = STATUS_CONFIG[job.status] || STATUS_CONFIG.queued;
                    const Icon = cfg.icon;
                    const duration = job.startedAt && job.completedAt
                      ? `${((new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime()) / 1000).toFixed(1)}s`
                      : '-';

                    return (
                      <tr key={job.id} className="hover:bg-muted/30">
                        <td className="px-4 py-2.5">
                          <span className={`inline-flex items-center gap-1.5 ${cfg.color}`}>
                            <Icon className={`h-4 w-4 ${job.status === 'processing' ? 'animate-spin' : ''}`} />
                            {cfg.label}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-medium">{job.promptName}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{job.keyword || '-'}</td>
                        <td className="px-4 py-2.5">
                          <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs">
                            {job.provider}/{job.model}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-muted-foreground">
                          {job.actualCost != null
                            ? `$${job.actualCost.toFixed(4)}`
                            : job.costEstimate != null
                              ? `~$${job.costEstimate.toFixed(4)}`
                              : '-'}
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground">{duration}</td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            {(job.status === 'failed' || job.status === 'completed') && (
                              <button
                                onClick={() => regenerateMutation.mutate(job.id)}
                                className="rounded p-1 hover:bg-muted" title="Regenerate"
                              >
                                <RefreshCw className="h-4 w-4 text-muted-foreground" />
                              </button>
                            )}
                            {job.status === 'queued' && (
                              <button
                                onClick={() => cancelMutation.mutate(job.id)}
                                className="rounded p-1 hover:bg-muted" title="Cancel"
                              >
                                <Ban className="h-4 w-4 text-red-500" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Error details for failed jobs */}
          {jobs.some((j) => j.status === 'failed' && j.errorMessage) && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
              <h3 className="text-sm font-medium text-red-800 dark:text-red-300">Failed Jobs</h3>
              <div className="mt-2 space-y-2">
                {jobs
                  .filter((j) => j.status === 'failed' && j.errorMessage)
                  .map((j) => (
                    <div key={j.id} className="text-xs text-red-700 dark:text-red-400">
                      <strong>#{j.id}</strong> ({j.promptName}{j.keyword ? ` / ${j.keyword}` : ''}): {j.errorMessage}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
