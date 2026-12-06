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
  Grid3X3,
  List,
  ThumbsUp,
  ThumbsDown,
  Calendar,
  LayoutGrid,
  RefreshCw,
  CheckSquare,
  Square,
} from 'lucide-react';

interface Campaign {
  id: number;
  name: string;
  status: string;
  primaryKeyword: string;
}

interface PinImage {
  id: number;
  fileName: string;
  mimeType?: string;
  driveFileId: string | null;
  uploadStatus: string;
  width?: number | null;
  height?: number | null;
}

interface PinItem {
  id: number;
  campaignId: number;
  imageId: number;
  title: string;
  description: string;
  altText: string | null;
  destinationUrl: string;
  secondaryKeyword: string | null;
  approvalStatus: string;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  image: PinImage;
  keyword: string | null;
  board: { id: number; name: string } | null;
}

interface DashboardStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  withBoard: number;
  withoutBoard: number;
  withoutAlt: number;
  scheduled: number;
  published: number;
  readyToPublish: number;
}

interface Board {
  id: number;
  name: string;
  description: string | null;
  boardType: string;
  topic: string | null;
  isPublishingTarget: boolean;
  pinCount: number | null;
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

const STATUS_BADGES: Record<string, { color: string; label: string }> = {
  pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
  approved: { color: 'bg-green-100 text-green-800', label: 'Approved' },
  rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' },
};

export default function PinManagementPage() {
  const [activeTab, setActiveTab] = useState<'gallery' | 'seo'>('gallery');
  const [selectedCampaign, setSelectedCampaign] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [boardFilter, setBoardFilter] = useState<string>('');
  const [keywordFilter, setKeywordFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedPins, setSelectedPins] = useState<Set<number>>(new Set());
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [editingPin, setEditingPin] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', altText: '', destinationUrl: '', secondaryKeyword: '' });
  const [showValidation, setShowValidation] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const queryClient = useQueryClient();

  const { data: campaigns } = useQuery<Campaign[]>({
    queryKey: ['campaigns'],
    queryFn: () => api.get('/campaigns'),
  });

  const { data: galleryPins, isLoading: galleryLoading } = useQuery<PinItem[]>({
    queryKey: ['pin-gallery', selectedCampaign, statusFilter, boardFilter, keywordFilter, sortBy, sortOrder],
    queryFn: () => {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (boardFilter) params.set('boardId', boardFilter);
      if (keywordFilter) params.set('keyword', keywordFilter);
      if (sortBy) params.set('sort', sortBy);
      if (sortOrder) params.set('order', sortOrder);
      const qs = params.toString();
      return api.get(`/pins/campaigns/${selectedCampaign}/gallery${qs ? `?${qs}` : ''}`);
    },
    enabled: !!selectedCampaign && activeTab === 'gallery',
  });

  const { data: dashStats } = useQuery<DashboardStats>({
    queryKey: ['pin-dashboard', selectedCampaign],
    queryFn: () => api.get(`/pins/campaigns/${selectedCampaign}/dashboard`),
    enabled: !!selectedCampaign && activeTab === 'gallery',
  });

  const { data: boards } = useQuery<Board[]>({
    queryKey: ['boards'],
    queryFn: () => api.get('/pins/boards'),
    enabled: activeTab === 'gallery',
  });

  const { data: seoPins, isLoading: seoLoading } = useQuery<PinItem[]>({
    queryKey: ['seo-pins', selectedCampaign, statusFilter],
    queryFn: () => {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      return api.get(`/seo/campaigns/${selectedCampaign}/pins${qs}`);
    },
    enabled: !!selectedCampaign && activeTab === 'seo',
  });

  const { data: seoStats } = useQuery<SeoStats>({
    queryKey: ['seo-stats', selectedCampaign],
    queryFn: () => api.get(`/seo/campaigns/${selectedCampaign}/stats`),
    enabled: !!selectedCampaign && activeTab === 'seo',
  });

  const { data: validation } = useQuery<ValidationResult>({
    queryKey: ['seo-validation', selectedCampaign],
    queryFn: () => api.get(`/seo/campaigns/${selectedCampaign}/validate`),
    enabled: !!selectedCampaign && showValidation && activeTab === 'seo',
  });

  const approveMutation = useMutation({
    mutationFn: ({ pinId, action }: { pinId: number; action: string }) =>
      api.patch(`/pins/${pinId}/approve`, { pinId, action }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pin-gallery'] });
      queryClient.invalidateQueries({ queryKey: ['pin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['seo-stats'] });
    },
  });

  const bulkApproveMutation = useMutation({
    mutationFn: (dto: { pinIds: number[]; action: string }) =>
      api.post('/pins/bulk/approve', dto),
    onSuccess: (_, vars) => {
      setBannerMsg({ type: 'success', text: `${vars.pinIds.length} pin(s) ${vars.action}` });
      setSelectedPins(new Set());
      queryClient.invalidateQueries({ queryKey: ['pin-gallery'] });
      queryClient.invalidateQueries({ queryKey: ['pin-dashboard'] });
    },
    onError: (err: Error) => setBannerMsg({ type: 'error', text: err.message }),
  });

  const bulkBoardMutation = useMutation({
    mutationFn: (dto: { pinIds: number[]; boardId: number }) =>
      api.post('/pins/bulk/assign-board', dto),
    onSuccess: (data: any) => {
      setBannerMsg({ type: 'success', text: `${data.updated} pin(s) assigned to ${data.boardName}` });
      setSelectedPins(new Set());
      queryClient.invalidateQueries({ queryKey: ['pin-gallery'] });
    },
    onError: (err: Error) => setBannerMsg({ type: 'error', text: err.message }),
  });

  const bulkScheduleMutation = useMutation({
    mutationFn: (dto: { pinIds: number[] }) =>
      api.post('/pins/bulk/schedule', dto),
    onSuccess: (data: any) => {
      setBannerMsg({ type: 'success', text: `${data.queued} pin(s) queued, ${data.skipped} skipped` });
      setSelectedPins(new Set());
      queryClient.invalidateQueries({ queryKey: ['pin-gallery'] });
      queryClient.invalidateQueries({ queryKey: ['pin-dashboard'] });
    },
    onError: (err: Error) => setBannerMsg({ type: 'error', text: err.message }),
  });

  const regenerateMutation = useMutation({
    mutationFn: (pinId: number) =>
      api.post(`/pins/${pinId}/regenerate`, { pinId }),
    onSuccess: () => {
      setBannerMsg({ type: 'success', text: 'SEO content regenerated' });
      queryClient.invalidateQueries({ queryKey: ['pin-gallery'] });
      queryClient.invalidateQueries({ queryKey: ['seo-pins'] });
    },
    onError: (err: Error) => setBannerMsg({ type: 'error', text: err.message }),
  });

  const generateSeoMutation = useMutation({
    mutationFn: () => api.post('/seo/generate', { campaignId: selectedCampaign }),
    onSuccess: (data: any) => {
      setBannerMsg({ type: 'success', text: data.message });
      queryClient.invalidateQueries({ queryKey: ['seo-pins'] });
      queryClient.invalidateQueries({ queryKey: ['seo-stats'] });
    },
    onError: (err: Error) => setBannerMsg({ type: 'error', text: err.message }),
  });

  const updatePinMutation = useMutation({
    mutationFn: ({ pinId, data }: { pinId: number; data: any }) =>
      api.put(`/seo/pins/${pinId}`, data),
    onSuccess: () => {
      setEditingPin(null);
      queryClient.invalidateQueries({ queryKey: ['seo-pins'] });
      queryClient.invalidateQueries({ queryKey: ['pin-gallery'] });
    },
  });

  const togglePin = (id: number) => {
    setSelectedPins((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (!galleryPins) return;
    if (selectedPins.size === galleryPins.length) {
      setSelectedPins(new Set());
    } else {
      setSelectedPins(new Set(galleryPins.map((p) => p.id)));
    }
  };

  const startEdit = (pin: PinItem) => {
    setEditingPin(pin.id);
    setEditForm({
      title: pin.title,
      description: pin.description,
      altText: pin.altText || '',
      destinationUrl: pin.destinationUrl,
      secondaryKeyword: pin.secondaryKeyword || '',
    });
  };

  return (
    <div className="space-y-4">
      {bannerMsg && (
        <div className={`rounded-md p-3 text-sm ${bannerMsg.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {bannerMsg.text}
          <button onClick={() => setBannerMsg(null)} className="ml-2 font-medium underline">Dismiss</button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Pin Management</h1>
          <p className="text-sm text-muted-foreground">Review, approve, and manage your pins</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('gallery')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${activeTab === 'gallery' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
          >
            <LayoutGrid className="mr-1 inline h-4 w-4" />Gallery
          </button>
          <button
            onClick={() => setActiveTab('seo')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${activeTab === 'seo' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
          >
            <FileText className="mr-1 inline h-4 w-4" />SEO Review
          </button>
        </div>
      </div>

      {/* Campaign selector */}
      <div className="flex items-center gap-3">
        <select
          value={selectedCampaign || ''}
          onChange={(e) => { setSelectedCampaign(e.target.value ? Number(e.target.value) : null); setSelectedPins(new Set()); }}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        >
          <option value="">Select Campaign</option>
          {campaigns?.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {!selectedCampaign ? (
        <div className="rounded-lg border bg-muted/50 p-12 text-center text-muted-foreground">
          <LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-50" />
          <p>Select a campaign to manage pins</p>
        </div>
      ) : activeTab === 'gallery' ? (
        <GalleryTab
          pins={galleryPins || []}
          loading={galleryLoading}
          stats={dashStats}
          boards={boards || []}
          selectedPins={selectedPins}
          viewMode={viewMode}
          sortBy={sortBy}
          sortOrder={sortOrder}
          boardFilter={boardFilter}
          keywordFilter={keywordFilter}
          togglePin={togglePin}
          selectAll={selectAll}
          setViewMode={setViewMode}
          setSortBy={setSortBy}
          setSortOrder={setSortOrder}
          setBoardFilter={setBoardFilter}
          setKeywordFilter={setKeywordFilter}
          onApprove={(id) => approveMutation.mutate({ pinId: id, action: 'approved' })}
          onReject={(id) => approveMutation.mutate({ pinId: id, action: 'rejected' })}
          onBulkApprove={(action) => bulkApproveMutation.mutate({ pinIds: Array.from(selectedPins), action })}
          onBulkBoard={(boardId) => bulkBoardMutation.mutate({ pinIds: Array.from(selectedPins), boardId })}
          onBulkSchedule={() => bulkScheduleMutation.mutate({ pinIds: Array.from(selectedPins) })}
          onRegenerate={(id) => regenerateMutation.mutate(id)}
          bulkLoading={bulkApproveMutation.isPending || bulkBoardMutation.isPending || bulkScheduleMutation.isPending}
        />
      ) : (
        <SeoTab
          pins={seoPins || []}
          loading={seoLoading}
          stats={seoStats}
          validation={validation}
          showValidation={showValidation}
          setShowValidation={setShowValidation}
          editingPin={editingPin}
          editForm={editForm}
          setEditForm={setEditForm}
          onStartEdit={startEdit}
          onCancelEdit={() => setEditingPin(null)}
          onSaveEdit={(pinId) => updatePinMutation.mutate({ pinId, data: editForm })}
          onGenerate={() => generateSeoMutation.mutate()}
          generateLoading={generateSeoMutation.isPending}
          saveLoading={updatePinMutation.isPending}
        />
      )}
    </div>
  );
}

/* ─── Gallery Tab ─── */

function GalleryTab({
  pins, loading, stats, boards, selectedPins, viewMode, sortBy, sortOrder,
  boardFilter, keywordFilter,
  togglePin, selectAll, setViewMode, setSortBy, setSortOrder,
  setBoardFilter, setKeywordFilter,
  onApprove, onReject, onBulkApprove, onBulkBoard, onBulkSchedule, onRegenerate,
  bulkLoading,
}: {
  pins: PinItem[];
  loading: boolean;
  stats: DashboardStats | undefined;
  boards: Board[];
  selectedPins: Set<number>;
  viewMode: 'grid' | 'list';
  sortBy: string;
  sortOrder: string;
  boardFilter: string;
  keywordFilter: string;
  togglePin: (id: number) => void;
  selectAll: () => void;
  setViewMode: (m: 'grid' | 'list') => void;
  setSortBy: (s: string) => void;
  setSortOrder: (s: string) => void;
  setBoardFilter: (s: string) => void;
  setKeywordFilter: (s: string) => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  onBulkApprove: (action: string) => void;
  onBulkBoard: (boardId: number) => void;
  onBulkSchedule: () => void;
  onRegenerate: (id: number) => void;
  bulkLoading: boolean;
}) {
  const [bulkBoardId, setBulkBoardId] = useState('');

  return (
    <>
      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="Total" value={stats.total} icon={<LayoutGrid className="h-4 w-4" />} />
          <StatCard label="Pending" value={stats.pending} icon={<AlertTriangle className="h-4 w-4 text-yellow-500" />} color="text-yellow-600" />
          <StatCard label="Approved" value={stats.approved} icon={<CheckCircle className="h-4 w-4 text-green-500" />} color="text-green-600" />
          <StatCard label="Rejected" value={stats.rejected} icon={<XCircle className="h-4 w-4 text-red-500" />} color="text-red-600" />
          <StatCard label="Ready to Publish" value={stats.readyToPublish} icon={<Zap className="h-4 w-4 text-blue-500" />} color="text-blue-600" />
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/30 p-2">
        {/* Select all */}
        <button onClick={selectAll} className="flex items-center gap-1 rounded px-2 py-1 text-xs hover:bg-muted" title="Select all">
          {selectedPins.size === pins.length && pins.length > 0 ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
          <span>{selectedPins.size > 0 ? `${selectedPins.size} selected` : 'Select'}</span>
        </button>

        <div className="h-5 w-px bg-border" />

        {/* Bulk actions */}
        {selectedPins.size > 0 && (
          <>
            <button
              onClick={() => onBulkApprove('approved')}
              disabled={bulkLoading}
              className="flex items-center gap-1 rounded bg-green-100 px-2 py-1 text-xs text-green-800 hover:bg-green-200"
            >
              <ThumbsUp className="h-3 w-3" />Approve
            </button>
            <button
              onClick={() => onBulkApprove('rejected')}
              disabled={bulkLoading}
              className="flex items-center gap-1 rounded bg-red-100 px-2 py-1 text-xs text-red-800 hover:bg-red-200"
            >
              <ThumbsDown className="h-3 w-3" />Reject
            </button>
            <select
              value={bulkBoardId}
              onChange={(e) => { if (e.target.value) { onBulkBoard(Number(e.target.value)); setBulkBoardId(''); } }}
              className="rounded border bg-background px-2 py-1 text-xs"
            >
              <option value="">Assign Board...</option>
              {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <button
              onClick={onBulkSchedule}
              disabled={bulkLoading}
              className="flex items-center gap-1 rounded bg-blue-100 px-2 py-1 text-xs text-blue-800 hover:bg-blue-200"
            >
              <Calendar className="h-3 w-3" />Schedule
            </button>
            <div className="h-5 w-px bg-border" />
          </>
        )}

        {/* Filters */}
        <select
          value={boardFilter}
          onChange={(e) => setBoardFilter(e.target.value)}
          className="rounded border bg-background px-2 py-1 text-xs"
        >
          <option value="">All Boards</option>
          {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>

        <div className="relative">
          <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Keyword..."
            value={keywordFilter}
            onChange={(e) => setKeywordFilter(e.target.value)}
            className="rounded border bg-background py-1 pl-6 pr-2 text-xs"
          />
        </div>

        <select
          value={`${sortBy}-${sortOrder}`}
          onChange={(e) => { const [s, o] = e.target.value.split('-'); setSortBy(s); setSortOrder(o); }}
          className="rounded border bg-background px-2 py-1 text-xs"
        >
          <option value="createdAt-desc">Newest</option>
          <option value="createdAt-asc">Oldest</option>
          <option value="title-asc">Title A-Z</option>
          <option value="title-desc">Title Z-A</option>
          <option value="approvalStatus-asc">Status</option>
        </select>

        <div className="ml-auto flex gap-1">
          <button onClick={() => setViewMode('grid')} className={`rounded p-1 ${viewMode === 'grid' ? 'bg-muted' : ''}`}>
            <Grid3X3 className="h-4 w-4" />
          </button>
          <button onClick={() => setViewMode('list')} className={`rounded p-1 ${viewMode === 'list' ? 'bg-muted' : ''}`}>
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Pin Gallery */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : pins.length === 0 ? (
        <div className="rounded-lg border bg-muted/50 p-12 text-center text-muted-foreground">
          <Image className="mx-auto mb-3 h-10 w-10 opacity-50" />
          <p>No pins found. Generate SEO content first.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {pins.map((pin) => (
            <PinCard
              key={pin.id}
              pin={pin}
              selected={selectedPins.has(pin.id)}
              onToggle={() => togglePin(pin.id)}
              onApprove={() => onApprove(pin.id)}
              onReject={() => onReject(pin.id)}
              onRegenerate={() => onRegenerate(pin.id)}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {pins.map((pin) => (
            <PinListRow
              key={pin.id}
              pin={pin}
              selected={selectedPins.has(pin.id)}
              onToggle={() => togglePin(pin.id)}
              onApprove={() => onApprove(pin.id)}
              onReject={() => onReject(pin.id)}
              onRegenerate={() => onRegenerate(pin.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}

/* ─── Pin Card (Grid View) ─── */

function PinCard({
  pin, selected, onToggle, onApprove, onReject, onRegenerate,
}: {
  pin: PinItem;
  selected: boolean;
  onToggle: () => void;
  onApprove: () => void;
  onReject: () => void;
  onRegenerate: () => void;
}) {
  const badge = STATUS_BADGES[pin.approvalStatus] || STATUS_BADGES.pending;

  return (
    <div className={`group relative rounded-lg border bg-card transition-shadow hover:shadow-md ${selected ? 'ring-2 ring-primary' : ''}`}>
      {/* Checkbox */}
      <button onClick={onToggle} className="absolute left-2 top-2 z-10 rounded bg-white/80 p-0.5">
        {selected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
      </button>

      {/* Image placeholder */}
      <div className="flex aspect-[4/5] items-center justify-center rounded-t-lg bg-muted">
        <Image className="h-10 w-10 text-muted-foreground/40" />
        <span className="absolute bottom-auto left-auto right-2 top-2 text-[10px]">
          <span className={`rounded-full px-2 py-0.5 font-medium ${badge.color}`}>{badge.label}</span>
        </span>
      </div>

      {/* Content */}
      <div className="space-y-1 p-3">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug">{pin.title}</h3>
        {pin.board && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <LayoutGrid className="h-3 w-3" />{pin.board.name}
          </div>
        )}
        {pin.keyword && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Hash className="h-3 w-3" />{pin.keyword}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 border-t p-2">
        {pin.approvalStatus !== 'approved' && (
          <button onClick={onApprove} className="rounded p-1 text-green-600 hover:bg-green-50" title="Approve">
            <ThumbsUp className="h-3.5 w-3.5" />
          </button>
        )}
        {pin.approvalStatus !== 'rejected' && (
          <button onClick={onReject} className="rounded p-1 text-red-600 hover:bg-red-50" title="Reject">
            <ThumbsDown className="h-3.5 w-3.5" />
          </button>
        )}
        <button onClick={onRegenerate} className="rounded p-1 text-muted-foreground hover:bg-muted" title="Regenerate SEO">
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ─── Pin List Row ─── */

function PinListRow({
  pin, selected, onToggle, onApprove, onReject, onRegenerate,
}: {
  pin: PinItem;
  selected: boolean;
  onToggle: () => void;
  onApprove: () => void;
  onReject: () => void;
  onRegenerate: () => void;
}) {
  const badge = STATUS_BADGES[pin.approvalStatus] || STATUS_BADGES.pending;

  return (
    <div className={`flex items-center gap-3 rounded-md border bg-card p-3 ${selected ? 'ring-2 ring-primary' : ''}`}>
      <button onClick={onToggle}>
        {selected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
      </button>
      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded bg-muted">
        <Image className="h-5 w-5 text-muted-foreground/40" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{pin.title}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {pin.board && <span>{pin.board.name}</span>}
          {pin.keyword && <span>#{pin.keyword}</span>}
        </div>
      </div>
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge.color}`}>{badge.label}</span>
      <div className="flex gap-1">
        {pin.approvalStatus !== 'approved' && (
          <button onClick={onApprove} className="rounded p-1 text-green-600 hover:bg-green-50"><ThumbsUp className="h-3.5 w-3.5" /></button>
        )}
        {pin.approvalStatus !== 'rejected' && (
          <button onClick={onReject} className="rounded p-1 text-red-600 hover:bg-red-50"><ThumbsDown className="h-3.5 w-3.5" /></button>
        )}
        <button onClick={onRegenerate} className="rounded p-1 text-muted-foreground hover:bg-muted"><RefreshCw className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
}

/* ─── SEO Tab ─── */

function SeoTab({
  pins, loading, stats, validation, showValidation, setShowValidation,
  editingPin, editForm, setEditForm, onStartEdit, onCancelEdit, onSaveEdit,
  onGenerate, generateLoading, saveLoading,
}: {
  pins: PinItem[];
  loading: boolean;
  stats: SeoStats | undefined;
  validation: ValidationResult | undefined;
  showValidation: boolean;
  setShowValidation: (v: boolean) => void;
  editingPin: number | null;
  editForm: { title: string; description: string; altText: string; destinationUrl: string; secondaryKeyword: string };
  setEditForm: (f: any) => void;
  onStartEdit: (pin: PinItem) => void;
  onCancelEdit: () => void;
  onSaveEdit: (pinId: number) => void;
  onGenerate: () => void;
  generateLoading: boolean;
  saveLoading: boolean;
}) {
  return (
    <>
      {/* SEO Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <StatCard label="Total" value={stats.total} icon={<BarChart3 className="h-4 w-4" />} />
          <StatCard label="Pending" value={stats.pending} icon={<AlertTriangle className="h-4 w-4 text-yellow-500" />} color="text-yellow-600" />
          <StatCard label="Approved" value={stats.approved} icon={<CheckCircle className="h-4 w-4 text-green-500" />} color="text-green-600" />
          <StatCard label="Rejected" value={stats.rejected} icon={<XCircle className="h-4 w-4 text-red-500" />} color="text-red-600" />
          <StatCard label="With Board" value={stats.withBoard} icon={<LayoutGrid className="h-4 w-4" />} />
          <StatCard label="No Alt Text" value={stats.withoutAlt} icon={<AlertTriangle className="h-4 w-4 text-orange-500" />} color="text-orange-600" />
        </div>
      )}

      {/* Actions bar */}
      <div className="flex items-center gap-2">
        <button onClick={onGenerate} disabled={generateLoading} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
          {generateLoading ? <Loader2 className="mr-1 inline h-4 w-4 animate-spin" /> : <Zap className="mr-1 inline h-4 w-4" />}
          Generate SEO
        </button>
        <button onClick={() => setShowValidation(!showValidation)} className="rounded-md border px-3 py-2 text-sm hover:bg-muted">
          <AlertTriangle className="mr-1 inline h-4 w-4" />Validate
        </button>
      </div>

      {/* Validation Panel */}
      {showValidation && validation && (
        <div className="rounded-md border bg-muted/30 p-3">
          <h3 className="mb-2 text-sm font-medium">
            Validation: {validation.valid ? (
              <span className="text-green-600">All clear</span>
            ) : (
              <span className="text-red-600">{validation.issueCount} issue(s)</span>
            )}
          </h3>
          {validation.issues.length > 0 && (
            <div className="max-h-40 space-y-1 overflow-auto">
              {validation.issues.map((iss, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <span className="rounded bg-muted px-1 font-mono">Pin {iss.pinId}</span>
                  <span className="font-medium">{iss.field}:</span>
                  <span className="text-muted-foreground">{iss.issue}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pin List */}
      {loading ? (
        <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : pins.length === 0 ? (
        <div className="rounded-lg border bg-muted/50 p-12 text-center text-muted-foreground">
          <FileText className="mx-auto mb-3 h-10 w-10 opacity-50" />
          <p>No pins with SEO content. Generate SEO content first.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pins.map((pin) => (
            <div key={pin.id} className="rounded-md border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded bg-muted">
                    <Image className="h-6 w-6 text-muted-foreground/40" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${(STATUS_BADGES[pin.approvalStatus] || STATUS_BADGES.pending).color}`}>
                        {(STATUS_BADGES[pin.approvalStatus] || STATUS_BADGES.pending).label}
                      </span>
                      {pin.keyword && <span className="rounded bg-muted px-1.5 py-0.5 text-xs">{pin.keyword}</span>}
                      {pin.board && <span className="text-xs text-muted-foreground">{pin.board.name}</span>}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{pin.image.fileName}</p>
                  </div>
                </div>
                <button onClick={() => editingPin === pin.id ? onCancelEdit() : onStartEdit(pin)} className="rounded p-1 hover:bg-muted">
                  {editingPin === pin.id ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                </button>
              </div>

              {editingPin === pin.id ? (
                <div className="mt-3 space-y-2">
                  <div>
                    <label className="text-xs font-medium">Title ({editForm.title.length}/100)</label>
                    <input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} maxLength={100} className="w-full rounded border bg-background px-2 py-1 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Description ({editForm.description.length}/500)</label>
                    <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} maxLength={500} rows={3} className="w-full rounded border bg-background px-2 py-1 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Alt Text ({editForm.altText.length}/500)</label>
                    <input value={editForm.altText} onChange={(e) => setEditForm({ ...editForm, altText: e.target.value })} maxLength={500} className="w-full rounded border bg-background px-2 py-1 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Destination URL</label>
                    <input value={editForm.destinationUrl} onChange={(e) => setEditForm({ ...editForm, destinationUrl: e.target.value })} className="w-full rounded border bg-background px-2 py-1 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium">Secondary Keyword</label>
                    <input value={editForm.secondaryKeyword} onChange={(e) => setEditForm({ ...editForm, secondaryKeyword: e.target.value })} className="w-full rounded border bg-background px-2 py-1 text-sm" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => onSaveEdit(pin.id)} disabled={saveLoading} className="rounded bg-primary px-3 py-1 text-xs text-primary-foreground">
                      {saveLoading ? <Loader2 className="inline h-3 w-3 animate-spin" /> : <Save className="mr-1 inline h-3 w-3" />}Save
                    </button>
                    <button onClick={onCancelEdit} className="rounded border px-3 py-1 text-xs">Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 space-y-1">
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
          ))}
        </div>
      )}
    </>
  );
}

/* ─── Stat Card ─── */

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color?: string }) {
  return (
    <div className="rounded-md border bg-card p-3">
      <div className="flex items-center justify-between">
        {icon}
        <span className={`text-lg font-semibold ${color || ''}`}>{value}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
