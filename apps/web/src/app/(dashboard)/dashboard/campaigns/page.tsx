'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Plus, MoreVertical, Copy, Trash2, Pause, Play, CheckCircle, Archive } from 'lucide-react';
import Link from 'next/link';

interface Campaign {
  id: number;
  name: string;
  primaryKeyword: string;
  destinationUrl: string;
  description: string | null;
  pinCountRequested: number;
  status: string;
  autopilotEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CampaignStats {
  total: number;
  draft: number;
  active: number;
  paused: number;
  completed: number;
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  active: 'bg-success/15 text-success',
  paused: 'bg-warning/15 text-warning',
  completed: 'bg-primary/15 text-primary',
  archived: 'bg-muted text-muted-foreground',
};

const STATUS_ACTIONS: Record<string, { label: string; status: string; icon: any }[]> = {
  draft: [
    { label: 'Activate', status: 'active', icon: Play },
    { label: 'Archive', status: 'archived', icon: Archive },
  ],
  active: [
    { label: 'Pause', status: 'paused', icon: Pause },
    { label: 'Complete', status: 'completed', icon: CheckCircle },
    { label: 'Archive', status: 'archived', icon: Archive },
  ],
  paused: [
    { label: 'Resume', status: 'active', icon: Play },
    { label: 'Archive', status: 'archived', icon: Archive },
  ],
  completed: [
    { label: 'Archive', status: 'archived', icon: Archive },
  ],
  archived: [
    { label: 'Restore to Draft', status: 'draft', icon: Play },
  ],
};

export default function CampaignsPage() {
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: campaigns = [], isLoading } = useQuery<Campaign[]>({
    queryKey: ['campaigns', statusFilter],
    queryFn: () => api.get(`/campaigns${statusFilter ? `?status=${statusFilter}` : ''}`),
  });

  const { data: stats } = useQuery<CampaignStats>({
    queryKey: ['campaign-stats'],
    queryFn: () => api.get('/campaigns/stats'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch(`/campaigns/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['campaign-stats'] });
      setOpenMenu(null);
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: number) => api.post(`/campaigns/${id}/duplicate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['campaign-stats'] });
      setOpenMenu(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/campaigns/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['campaign-stats'] });
      setOpenMenu(null);
    },
  });

  const filters = [
    { label: 'All', value: undefined, count: stats?.total },
    { label: 'Draft', value: 'draft', count: stats?.draft },
    { label: 'Active', value: 'active', count: stats?.active },
    { label: 'Paused', value: 'paused', count: stats?.paused },
    { label: 'Completed', value: 'completed', count: stats?.completed },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Campaigns</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your Pinterest marketing campaigns
          </p>
        </div>
        <Link
          href="/dashboard/campaigns/new"
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </Link>
      </div>

      <div className="flex gap-2">
        {filters.map((f) => (
          <button
            key={f.label}
            onClick={() => setStatusFilter(f.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              statusFilter === f.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {f.label}
            {f.count !== undefined && (
              <span className="ml-1.5 text-xs opacity-70">{f.count}</span>
            )}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border">
          <p className="text-sm text-muted-foreground">No campaigns yet</p>
          <Link
            href="/dashboard/campaigns/new"
            className="mt-3 flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Create your first campaign
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Keyword</th>
                <th className="px-4 py-3 font-medium">Pins</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Autopilot</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="w-10 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0 hover:bg-card/50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/campaigns/${c.id}`}
                      className="font-medium text-foreground hover:text-primary"
                    >
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.primaryKeyword}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.pinCountRequested}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_COLORS[c.status] ?? ''}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {c.autopilotEnabled ? (
                      <span className="text-xs font-medium text-success">ON</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Off</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                  <td className="relative px-4 py-3">
                    <button
                      onClick={() => setOpenMenu(openMenu === c.id ? null : c.id)}
                      className="rounded p-1 hover:bg-muted"
                    >
                      <MoreVertical className="h-4 w-4 text-muted-foreground" />
                    </button>
                    {openMenu === c.id && (
                      <div className="absolute right-4 top-10 z-10 w-48 rounded-md border border-border bg-card py-1 shadow-lg">
                        {(STATUS_ACTIONS[c.status] ?? []).map((action) => (
                          <button
                            key={action.status}
                            onClick={() => statusMutation.mutate({ id: c.id, status: action.status })}
                            className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                          >
                            <action.icon className="h-4 w-4" />
                            {action.label}
                          </button>
                        ))}
                        <button
                          onClick={() => duplicateMutation.mutate(c.id)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                        >
                          <Copy className="h-4 w-4" />
                          Duplicate
                        </button>
                        <hr className="my-1 border-border" />
                        <button
                          onClick={() => {
                            if (confirm('Delete this campaign?')) {
                              deleteMutation.mutate(c.id);
                            }
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-muted"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
