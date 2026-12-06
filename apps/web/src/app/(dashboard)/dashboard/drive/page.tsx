'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  HardDrive,
  FolderPlus,
  Link2,
  Loader2,
  CheckCircle,
  XCircle,
  RefreshCw,
  Upload,
  Folder,
  FileImage,
  ChevronRight,
  ArrowLeft,
  Trash2,
  AlertTriangle,
  Cloud,
  CloudOff,
} from 'lucide-react';

interface DriveConnection {
  id: number;
  googleEmail: string;
  isActive: boolean;
  tokenExpiresAt: string | null;
  scopes: string;
  folderCount: number;
  createdAt: string;
}

interface DriveFolder {
  id: number;
  connectionId: number;
  campaignId: number | null;
  driveFolderId: string;
  folderName: string;
  folderPath: string | null;
  purpose: string;
  createdAt: string;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  isFolder: boolean;
  size: number | null;
  createdTime: string;
}

interface Campaign {
  id: number;
  name: string;
  status: string;
}

interface UploadStatus {
  total: number;
  uploaded: number;
  pending: number;
  failed: number;
  images: { id: number; fileName: string; driveFileId: string | null; uploadStatus: string }[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const REDIRECT_URI = typeof window !== 'undefined' ? `${window.location.origin}/dashboard/drive` : '';

const PURPOSE_LABELS: Record<string, string> = {
  campaign_images: 'Campaign Images',
  reference_images: 'Reference Images',
  general: 'General',
};

export default function GoogleDrivePage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'connections' | 'folders' | 'uploads'>('connections');
  const [selectedConnectionId, setSelectedConnectionId] = useState<number | null>(null);
  const [browsePath, setBrowsePath] = useState<{ id: string; name: string }[]>([]);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [showLinkFolder, setShowLinkFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderPurpose, setNewFolderPurpose] = useState('campaign_images');
  const [newFolderCampaignId, setNewFolderCampaignId] = useState<number | null>(null);
  const [linkFolderId, setLinkFolderId] = useState('');
  const [linkFolderName, setLinkFolderName] = useState('');
  const [uploadCampaignId, setUploadCampaignId] = useState<number | null>(null);

  const { data: connections = [], isLoading: connectionsLoading } = useQuery<DriveConnection[]>({
    queryKey: ['drive-connections'],
    queryFn: () => api.get('/drive/connections'),
  });

  const { data: campaigns = [] } = useQuery<Campaign[]>({
    queryKey: ['campaigns'],
    queryFn: () => api.get('/campaigns'),
  });

  const { data: folders = [] } = useQuery<DriveFolder[]>({
    queryKey: ['drive-folders', selectedConnectionId],
    queryFn: () => api.get(`/drive/connections/${selectedConnectionId}/folders`),
    enabled: !!selectedConnectionId,
  });

  const currentBrowseId = browsePath.length > 0 ? browsePath[browsePath.length - 1].id : undefined;

  const { data: browseFiles = [], isLoading: browseLoading } = useQuery<DriveFile[]>({
    queryKey: ['drive-browse', selectedConnectionId, currentBrowseId],
    queryFn: () => {
      const params = currentBrowseId ? `?folderId=${currentBrowseId}` : '';
      return api.get(`/drive/connections/${selectedConnectionId}/browse${params}`);
    },
    enabled: !!selectedConnectionId && activeTab === 'folders',
  });

  const { data: uploadStatus } = useQuery<UploadStatus>({
    queryKey: ['drive-upload-status', uploadCampaignId],
    queryFn: () => api.get(`/drive/campaigns/${uploadCampaignId}/status`),
    enabled: !!uploadCampaignId && activeTab === 'uploads',
  });

  const connectMutation = useMutation({
    mutationFn: () => {
      const redirectUri = REDIRECT_URI;
      return api.get<{ url: string }>(`/drive/oauth-url?redirectUri=${encodeURIComponent(redirectUri)}`);
    },
    onSuccess: (data) => {
      if (typeof window !== 'undefined' && data.url) {
        window.location.href = data.url;
      }
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: (connectionId: number) =>
      api.post(`/drive/connections/${connectionId}/disconnect`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drive-connections'] }),
  });

  const reconnectMutation = useMutation({
    mutationFn: (connectionId: number) =>
      api.post(`/drive/connections/${connectionId}/reconnect`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drive-connections'] }),
  });

  const createFolderMutation = useMutation({
    mutationFn: () =>
      api.post(`/drive/connections/${selectedConnectionId}/folders`, {
        folderName: newFolderName,
        purpose: newFolderPurpose,
        campaignId: newFolderCampaignId,
        parentFolderId: currentBrowseId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drive-folders'] });
      queryClient.invalidateQueries({ queryKey: ['drive-browse'] });
      setShowCreateFolder(false);
      setNewFolderName('');
    },
  });

  const linkFolderMutation = useMutation({
    mutationFn: () =>
      api.post(`/drive/connections/${selectedConnectionId}/folders/link`, {
        driveFolderId: linkFolderId,
        folderName: linkFolderName,
        purpose: newFolderPurpose,
        campaignId: newFolderCampaignId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drive-folders'] });
      setShowLinkFolder(false);
      setLinkFolderId('');
      setLinkFolderName('');
    },
  });

  const removeFolderMutation = useMutation({
    mutationFn: (folderId: number) =>
      api.delete(`/drive/connections/${selectedConnectionId}/folders/${folderId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drive-folders'] }),
  });

  const batchUploadMutation = useMutation({
    mutationFn: (campaignId: number) =>
      api.post('/drive/upload/batch', { campaignId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drive-upload-status'] }),
  });

  const activeCampaigns = campaigns.filter((c) => c.status !== 'archived');
  const activeConnections = connections.filter((c) => c.isActive);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Google Drive</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Connect Google Drive to store and manage generated images
          </p>
        </div>
        {activeConnections.length === 0 && (
          <button
            onClick={() => connectMutation.mutate()}
            disabled={connectMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {connectMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Cloud className="h-4 w-4" />
            )}
            Connect Google Drive
          </button>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-border">
        {(['connections', 'folders', 'uploads'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab === 'connections' ? 'Connections' : tab === 'folders' ? 'Folders' : 'Upload Status'}
          </button>
        ))}
      </div>

      {/* Connections Tab */}
      {activeTab === 'connections' && (
        <div className="space-y-3">
          {connectionsLoading ? (
            <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
              Loading connections...
            </div>
          ) : connections.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border">
              <HardDrive className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                No Google Drive accounts connected
              </p>
              <p className="text-xs text-muted-foreground">
                Connect your Google account to store generated images in Drive
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {connections.map((conn) => (
                <div
                  key={conn.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className={`rounded-full p-2 ${conn.isActive ? 'bg-green-100 dark:bg-green-900/30' : 'bg-muted'}`}>
                      {conn.isActive ? (
                        <Cloud className="h-5 w-5 text-green-600 dark:text-green-400" />
                      ) : (
                        <CloudOff className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{conn.googleEmail}</p>
                      <p className="text-xs text-muted-foreground">
                        {conn.isActive ? 'Connected' : 'Disconnected'} &middot; {conn.folderCount} folder{conn.folderCount !== 1 ? 's' : ''} linked
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {conn.isActive ? (
                      <>
                        <button
                          onClick={() => {
                            setSelectedConnectionId(conn.id);
                            setActiveTab('folders');
                          }}
                          className="rounded px-3 py-1.5 text-xs font-medium hover:bg-muted"
                        >
                          Manage Folders
                        </button>
                        <button
                          onClick={() => disconnectMutation.mutate(conn.id)}
                          className="rounded px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          Disconnect
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => reconnectMutation.mutate(conn.id)}
                        disabled={reconnectMutation.isPending}
                        className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium hover:bg-muted"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Reconnect
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <button
                onClick={() => connectMutation.mutate()}
                disabled={connectMutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg border border-dashed border-border px-4 py-2 text-sm text-muted-foreground hover:border-primary hover:text-foreground"
              >
                <Cloud className="h-4 w-4" />
                Connect Another Account
              </button>
            </div>
          )}

          {connectMutation.isError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
              <AlertTriangle className="mr-1 inline h-4 w-4" />
              {connectMutation.error?.message}
            </div>
          )}
        </div>
      )}

      {/* Folders Tab */}
      {activeTab === 'folders' && (
        <div className="space-y-3">
          {/* Connection selector */}
          {connections.length > 1 && (
            <select
              value={selectedConnectionId ?? ''}
              onChange={(e) => {
                setSelectedConnectionId(e.target.value ? Number(e.target.value) : null);
                setBrowsePath([]);
              }}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="">Select account...</option>
              {activeConnections.map((c) => (
                <option key={c.id} value={c.id}>{c.googleEmail}</option>
              ))}
            </select>
          )}

          {!selectedConnectionId && activeConnections.length > 0 && (
            (() => { if (!selectedConnectionId && activeConnections.length === 1) setSelectedConnectionId(activeConnections[0].id); return null; })()
          )}

          {!selectedConnectionId ? (
            <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
              {activeConnections.length === 0
                ? 'Connect a Google account first'
                : 'Select an account to manage folders'}
            </div>
          ) : (
            <>
              {/* Linked folders */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-medium">Linked Folders</h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowLinkFolder(true)}
                      className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium hover:bg-muted"
                    >
                      <Link2 className="h-3 w-3" />
                      Link Existing
                    </button>
                    <button
                      onClick={() => setShowCreateFolder(true)}
                      className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium hover:bg-muted"
                    >
                      <FolderPlus className="h-3 w-3" />
                      Create New
                    </button>
                  </div>
                </div>

                {folders.length === 0 ? (
                  <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
                    No folders linked yet
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead className="border-b border-border bg-muted/50">
                        <tr>
                          <th className="px-4 py-2 text-left font-medium">Folder</th>
                          <th className="px-4 py-2 text-left font-medium">Purpose</th>
                          <th className="px-4 py-2 text-left font-medium">Campaign</th>
                          <th className="px-4 py-2 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {folders.map((f) => {
                          const campaign = campaigns.find((c) => c.id === f.campaignId);
                          return (
                            <tr key={f.id} className="hover:bg-muted/30">
                              <td className="px-4 py-2">
                                <span className="inline-flex items-center gap-1.5">
                                  <Folder className="h-4 w-4 text-muted-foreground" />
                                  {f.folderName}
                                </span>
                              </td>
                              <td className="px-4 py-2 text-muted-foreground">
                                {PURPOSE_LABELS[f.purpose] || f.purpose}
                              </td>
                              <td className="px-4 py-2 text-muted-foreground">
                                {campaign?.name || '-'}
                              </td>
                              <td className="px-4 py-2 text-right">
                                <button
                                  onClick={() => removeFolderMutation.mutate(f.id)}
                                  className="rounded p-1 hover:bg-muted"
                                  title="Unlink"
                                >
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Drive browser */}
              <div className="space-y-2">
                <h2 className="text-sm font-medium">Browse Drive</h2>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <button onClick={() => setBrowsePath([])} className="hover:text-foreground">
                    My Drive
                  </button>
                  {browsePath.map((p, i) => (
                    <span key={p.id} className="inline-flex items-center gap-1">
                      <ChevronRight className="h-3 w-3" />
                      <button
                        onClick={() => setBrowsePath(browsePath.slice(0, i + 1))}
                        className="hover:text-foreground"
                      >
                        {p.name}
                      </button>
                    </span>
                  ))}
                </div>

                {browsePath.length > 0 && (
                  <button
                    onClick={() => setBrowsePath(browsePath.slice(0, -1))}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Back
                  </button>
                )}

                {browseLoading ? (
                  <div className="flex h-20 items-center justify-center text-sm text-muted-foreground">
                    Loading...
                  </div>
                ) : browseFiles.length === 0 ? (
                  <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
                    Empty folder
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                    {browseFiles.map((f) => (
                      <div
                        key={f.id}
                        className={`flex items-center justify-between px-4 py-2 text-sm ${f.isFolder ? 'cursor-pointer hover:bg-muted/30' : ''}`}
                        onClick={() => {
                          if (f.isFolder) {
                            setBrowsePath([...browsePath, { id: f.id, name: f.name }]);
                          }
                        }}
                      >
                        <span className="inline-flex items-center gap-2">
                          {f.isFolder ? (
                            <Folder className="h-4 w-4 text-blue-500" />
                          ) : (
                            <FileImage className="h-4 w-4 text-muted-foreground" />
                          )}
                          {f.name}
                        </span>
                        {!f.isFolder && f.size && (
                          <span className="text-xs text-muted-foreground">
                            {(f.size / 1024).toFixed(0)} KB
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Create folder modal */}
              {showCreateFolder && (
                <div className="rounded-lg border border-border bg-card p-4 space-y-3">
                  <h3 className="text-sm font-medium">Create New Folder</h3>
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Folder name"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                  <div className="flex gap-3">
                    <select
                      value={newFolderPurpose}
                      onChange={(e) => setNewFolderPurpose(e.target.value)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    >
                      <option value="campaign_images">Campaign Images</option>
                      <option value="reference_images">Reference Images</option>
                      <option value="general">General</option>
                    </select>
                    <select
                      value={newFolderCampaignId ?? ''}
                      onChange={(e) => setNewFolderCampaignId(e.target.value ? Number(e.target.value) : null)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    >
                      <option value="">No campaign</option>
                      {activeCampaigns.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => createFolderMutation.mutate()}
                      disabled={!newFolderName || createFolderMutation.isPending}
                      className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      {createFolderMutation.isPending ? 'Creating...' : 'Create'}
                    </button>
                    <button
                      onClick={() => setShowCreateFolder(false)}
                      className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Link folder modal */}
              {showLinkFolder && (
                <div className="rounded-lg border border-border bg-card p-4 space-y-3">
                  <h3 className="text-sm font-medium">Link Existing Folder</h3>
                  <input
                    type="text"
                    value={linkFolderId}
                    onChange={(e) => setLinkFolderId(e.target.value)}
                    placeholder="Drive folder ID"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={linkFolderName}
                    onChange={(e) => setLinkFolderName(e.target.value)}
                    placeholder="Display name"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                  <div className="flex gap-3">
                    <select
                      value={newFolderPurpose}
                      onChange={(e) => setNewFolderPurpose(e.target.value)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    >
                      <option value="campaign_images">Campaign Images</option>
                      <option value="reference_images">Reference Images</option>
                      <option value="general">General</option>
                    </select>
                    <select
                      value={newFolderCampaignId ?? ''}
                      onChange={(e) => setNewFolderCampaignId(e.target.value ? Number(e.target.value) : null)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    >
                      <option value="">No campaign</option>
                      {activeCampaigns.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => linkFolderMutation.mutate()}
                      disabled={!linkFolderId || !linkFolderName || linkFolderMutation.isPending}
                      className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      {linkFolderMutation.isPending ? 'Linking...' : 'Link'}
                    </button>
                    <button
                      onClick={() => setShowLinkFolder(false)}
                      className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Upload Status Tab */}
      {activeTab === 'uploads' && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <select
              value={uploadCampaignId ?? ''}
              onChange={(e) => setUploadCampaignId(e.target.value ? Number(e.target.value) : null)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="">Select a campaign...</option>
              {activeCampaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            {uploadCampaignId && (
              <button
                onClick={() => batchUploadMutation.mutate(uploadCampaignId)}
                disabled={batchUploadMutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {batchUploadMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Upload All Pending
              </button>
            )}
          </div>

          {batchUploadMutation.isSuccess && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300">
              Uploaded: <strong>{(batchUploadMutation.data as any)?.uploaded}</strong>,
              Failed: <strong>{(batchUploadMutation.data as any)?.failed}</strong>
            </div>
          )}

          {batchUploadMutation.isError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
              <AlertTriangle className="mr-1 inline h-4 w-4" />
              {batchUploadMutation.error?.message}
            </div>
          )}

          {!uploadCampaignId ? (
            <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border">
              <Upload className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                Select a campaign to view upload status
              </p>
            </div>
          ) : uploadStatus ? (
            <>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: 'Total', value: uploadStatus.total, icon: FileImage },
                  { label: 'Uploaded', value: uploadStatus.uploaded, icon: CheckCircle },
                  { label: 'Pending', value: uploadStatus.pending, icon: Upload },
                  { label: 'Failed', value: uploadStatus.failed, icon: XCircle },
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

              {uploadStatus.images.length > 0 && (
                <div className="overflow-hidden rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border bg-muted/50">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium">File</th>
                        <th className="px-4 py-2 text-left font-medium">Status</th>
                        <th className="px-4 py-2 text-left font-medium">Drive ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {uploadStatus.images.map((img) => (
                        <tr key={img.id} className="hover:bg-muted/30">
                          <td className="px-4 py-2 font-medium">{img.fileName}</td>
                          <td className="px-4 py-2">
                            <span className={`inline-flex items-center gap-1 ${
                              img.uploadStatus === 'uploaded' ? 'text-green-500' :
                              img.uploadStatus === 'failed' ? 'text-red-500' :
                              'text-muted-foreground'
                            }`}>
                              {img.uploadStatus === 'uploaded' ? <CheckCircle className="h-3.5 w-3.5" /> :
                               img.uploadStatus === 'failed' ? <XCircle className="h-3.5 w-3.5" /> :
                               <Upload className="h-3.5 w-3.5" />}
                              {img.uploadStatus}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-muted-foreground font-mono text-xs">
                            {img.driveFileId || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-20 items-center justify-center text-sm text-muted-foreground">
              Loading...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
