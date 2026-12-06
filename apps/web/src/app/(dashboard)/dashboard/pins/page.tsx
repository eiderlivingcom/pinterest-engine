'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  FileText,
  Loader2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Zap,
  Edit3,
  Save,
  X,
  Search,
  Image,
  Hash,
  Link2,
  BarChart3,
  ChevronDown,
} from 'lucide-react';

interface Campaign {
  id: number;
  name: string;
  status: string;
  primaryKeyword: string;
}

interface PinItem {
  id: number;
  campaignId: number;
  imageId: number;
  keywordId: number | null;
  boardId: number | null;
  title: string;
  description: string;
  altText: string | null;
  destinationUrl: string;
  secondaryKeyword: string | null;
  approvalStatus: string;
  createdAt: string;
  image: { id: number; fileName: string; driveFileId: string | null; uploadStatus: string };
  keyword: string | null;
  board: { id: number; name: string } | null;
}

interface SeoStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  withBoard: number;
  withoutAlt: number;
}

interface ValidationResult {
  totalPins: number;
  issueCount: number;
  valid: boolean;
  issues: { pinId: number; field: string; issue: string }[];
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-900/20',
  approved: 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20',
  rejected: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20',
};

export default function PinsPage() {
  const queryClient = useQueryClient();
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [editingPinId, setEditingPinId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<{
    title: string;
    description: string;
    altText: string;
    destinationUrl: string;
    secondaryKeyword: string;
  }>({ title: '', description: '', altText: '', destinationUrl: '', secondaryKeyword: '' });
  const [showValidation, setShowValidation] = useState(false);

  const { data: campaigns = [] } = useQuery<Campaign[]>({
    queryKey: ['campaigns'],
    queryFn: () => api.get('/campaigns'),
  });

  const { data: stats } = useQuery<SeoStats>({
    queryKey: ['seo-stats', selectedCampaignId],
    queryFn: () => api.get(`/seo/campaigns/${selectedCampaignId}/stats`),
    enabled: !!selectedCampaignId,
  });

  const { data: pins = [], isLoading: pinsLoading } = useQuery<PinItem[]>({
    queryKey: ['seo-pins', selectedCampaignId, statusFilter],
    queryFn: () => {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      return api.get(`/seo/campaigns/${selectedCampaignId}/pins${params}`);
    },
    enabled: !!selectedCampaignId,
  });

  const { data: validation } = useQuery<ValidationResult>({
    queryKey: ['seo-validation', selectedCampaignId],
    queryFn: () => api.get(`/seo/campaigns/${selectedCampaignId}/validate`),
    enabled: !!selectedCampaignId && showValidation,
  });

  const generateMutation = useMutation({
    mutationFn: (campaignId: number) =>
      api.post('/seo/generate', { campaignId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seo-pins'] });
      queryClient.invalidateQueries({ queryKey: ['seo-stats'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ pinId, data }: { pinId: number; data: any }) =>
      api.put(`/seo/pins/${pinId}`, data),
    onSuccess: () => {
      setEditingPinId(null);
      queryClient.invalidateQueries({ queryKey: ['seo-pins'] });
      queryClient.invalidateQueries({ queryKey: ['seo-validation'] });
    },
  });

  const startEdit = (pin: PinItem) => {
    setEditingPinId(pin.id);
    setEditForm({
      title: pin.title,
      description: pin.description,
      altText: pin.altText || '',
      destinationUrl: pin.destinationUrl,
      secondaryKeyword: pin.secondaryKeyword || '',
    });
  };

  const saveEdit = (pinId: number) => {
    updateMutation.mutate({ pinId, data: editForm });
  };

  const activeCampaigns = campaigns.filter((c) => c.status !== 'archived');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Pin SEO Review</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review and edit SEO content for your Pins
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedCampaignId && (
            <>
              <button
                onClick={() => setShowValidation(!showValidation)}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
              >
                <AlertTriangle className="h-4 w-4" />
                Validate
              </button>
              <button
                onClick={() => generateMutation.mutate(selectedCampaignId)}
                disabled={generateMutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {generateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
                Generate SEO
              </button>
            </>
          )}
        </div>
      </div>

      {/* Campaign and status selectors */}
      <div className="flex items-center gap-3">
        <select
          value={selectedCampaignId ?? ''}
          onChange={(e) => {
            setSelectedCampaignId(e.target.value ? Number(e.target.value) : null);
            setStatusFilter('');
            setShowValidation(false);
            setEditingPinId(null);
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
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        )}
      </div>

      {/* Generation result banner */}
      {generateMutation.isSuccess && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300">
          {(generateMutation.data as any)?.message}
        </div>
      )}
      {generateMutation.isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          <AlertTriangle className="mr-1 inline h-4 w-4" />
          {generateMutation.error?.message}
        </div>
      )}

      {!selectedCampaignId ? (
        <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border">
          <FileText className="h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">
            Select a campaign to review Pin SEO content
          </p>
        </div>
      ) : (
        <>
          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-6 gap-3">
              {[
                { label: 'Total', value: stats.total, icon: FileText },
                { label: 'Pending', value: stats.pending, icon: Search },
                { label: 'Approved', value: stats.approved, icon: CheckCircle },
                { label: 'Rejected', value: stats.rejected, icon: XCircle },
                { label: 'With Board', value: stats.withBoard, icon: BarChart3 },
                { label: 'No Alt Text', value: stats.withoutAlt, icon: Image },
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

          {/* Validation panel */}
          {showValidation && validation && (
            <div className={`rounded-lg border p-4 ${
              validation.valid
                ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20'
                : 'border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20'
            }`}>
              <div className="flex items-center gap-2 text-sm font-medium">
                {validation.valid ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-yellow-600" />
                )}
                {validation.valid
                  ? 'All pins pass validation'
                  : `${validation.issueCount} issue(s) found across ${validation.totalPins} pins`}
              </div>
              {!validation.valid && (
                <div className="mt-2 max-h-40 overflow-y-auto space-y-1">
                  {validation.issues.map((issue, i) => (
                    <div key={i} className="text-xs text-yellow-800 dark:text-yellow-300">
                      Pin #{issue.pinId} &middot; <strong>{issue.field}</strong>: {issue.issue}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Pins list */}
          {pinsLoading ? (
            <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
              Loading pins...
            </div>
          ) : pins.length === 0 ? (
            <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border">
              <FileText className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {statusFilter
                  ? 'No pins match this filter'
                  : 'No pins yet. Generate SEO content for campaign images.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pins.map((pin) => {
                const isEditing = editingPinId === pin.id;

                return (
                  <div
                    key={pin.id}
                    className="rounded-lg border border-border bg-card p-4 space-y-3"
                  >
                    {/* Pin header */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded bg-muted text-xs font-mono text-muted-foreground">
                          <Image className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{pin.image.fileName}</span>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[pin.approvalStatus] || ''}`}>
                              {pin.approvalStatus}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            {pin.keyword && (
                              <span className="inline-flex items-center gap-1">
                                <Hash className="h-3 w-3" />
                                {pin.keyword}
                              </span>
                            )}
                            {pin.board && (
                              <span className="inline-flex items-center gap-1">
                                <BarChart3 className="h-3 w-3" />
                                {pin.board.name}
                              </span>
                            )}
                            {pin.destinationUrl && (
                              <span className="inline-flex items-center gap-1">
                                <Link2 className="h-3 w-3" />
                                {pin.destinationUrl.length > 40
                                  ? pin.destinationUrl.substring(0, 40) + '...'
                                  : pin.destinationUrl}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div>
                        {isEditing ? (
                          <div className="flex gap-1">
                            <button
                              onClick={() => saveEdit(pin.id)}
                              disabled={updateMutation.isPending}
                              className="rounded p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
                              title="Save"
                            >
                              <Save className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setEditingPinId(null)}
                              className="rounded p-1.5 text-muted-foreground hover:bg-muted"
                              title="Cancel"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => startEdit(pin)}
                            className="rounded p-1.5 text-muted-foreground hover:bg-muted"
                            title="Edit"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Editable fields */}
                    {isEditing ? (
                      <div className="space-y-2">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">
                            Title ({editForm.title.length}/100)
                          </label>
                          <input
                            type="text"
                            value={editForm.title}
                            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                            maxLength={100}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">
                            Description ({editForm.description.length}/500)
                          </label>
                          <textarea
                            value={editForm.description}
                            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                            maxLength={500}
                            rows={3}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">
                              Alt Text ({editForm.altText.length}/500)
                            </label>
                            <input
                              type="text"
                              value={editForm.altText}
                              onChange={(e) => setEditForm({ ...editForm, altText: e.target.value })}
                              maxLength={500}
                              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">
                              Destination URL
                            </label>
                            <input
                              type="text"
                              value={editForm.destinationUrl}
                              onChange={(e) => setEditForm({ ...editForm, destinationUrl: e.target.value })}
                              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div>
                          <span className="text-xs font-medium text-muted-foreground">Title: </span>
                          <span className="text-sm">{pin.title}</span>
                          <span className="ml-1 text-xs text-muted-foreground">({pin.title.length}/100)</span>
                        </div>
                        <div>
                          <span className="text-xs font-medium text-muted-foreground">Description: </span>
                          <span className="text-sm text-muted-foreground">{pin.description}</span>
                        </div>
                        {pin.altText && (
                          <div>
                            <span className="text-xs font-medium text-muted-foreground">Alt: </span>
                            <span className="text-sm text-muted-foreground">{pin.altText}</span>
                          </div>
                        )}
                        {pin.secondaryKeyword && (
                          <div>
                            <span className="text-xs font-medium text-muted-foreground">Secondary KW: </span>
                            <span className="text-xs rounded bg-muted px-1.5 py-0.5">{pin.secondaryKeyword}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
