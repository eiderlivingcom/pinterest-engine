'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Chrome,
  Trash2,
  RefreshCw,
  Monitor,
  Clock,
  Package,
} from 'lucide-react';

interface ExtensionDevice {
  id: number;
  deviceId: string;
  deviceName: string | null;
  browser: string | null;
  lastActiveAt: string;
  isActive: boolean;
  itemCount: number;
}

interface CollectedItem {
  id: number;
  itemType: string;
  rawData: any;
  pinterestUrl: string | null;
  status: string;
  createdAt: string;
}

const ITEM_TYPE_LABELS: Record<string, string> = {
  keyword: 'Keyword',
  pin: 'Pin',
  board: 'Board',
};

const ITEM_TYPE_COLORS: Record<string, string> = {
  keyword: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  pin: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  board: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

export default function ChromeExtensionPage() {
  const queryClient = useQueryClient();

  const { data: devices, isLoading: devicesLoading } = useQuery<ExtensionDevice[]>({
    queryKey: ['extension-devices'],
    queryFn: () => api.get('/extension/devices'),
  });

  const { data: items, isLoading: itemsLoading } = useQuery<CollectedItem[]>({
    queryKey: ['extension-items'],
    queryFn: () => api.get('/extension/items'),
  });

  const removeDevice = useMutation({
    mutationFn: (deviceId: string) => api.delete(`/extension/devices/${deviceId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['extension-devices'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Chrome Extension</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage connected browsers and collected items
        </p>
      </div>

      {/* Install Instructions */}
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Chrome className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-medium">Install Pinterest Engine Extension</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Load the extension in Chrome developer mode from{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">apps/extension/dist</code>
            </p>
            <ol className="mt-2 space-y-1 text-sm text-muted-foreground">
              <li>1. Build the extension: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">pnpm --filter @pe/extension build</code></li>
              <li>2. Open <code className="rounded bg-muted px-1.5 py-0.5 text-xs">chrome://extensions</code></li>
              <li>3. Enable Developer Mode</li>
              <li>4. Click "Load unpacked" and select the dist folder</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Connected Devices */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <Monitor className="h-4 w-4 text-muted-foreground" />
          Connected Devices
        </h3>

        {devicesLoading ? (
          <div className="mt-4 flex justify-center py-8">
            <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : !devices?.length ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No devices connected. Install the extension and sign in to get started.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {devices.map((device) => (
              <div
                key={device.deviceId}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <div className="flex items-center gap-3">
                  <div className={`h-2 w-2 rounded-full ${device.isActive ? 'bg-success' : 'bg-muted-foreground/30'}`} />
                  <div>
                    <p className="text-sm font-medium">{device.deviceName || 'Chrome Browser'}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(device.lastActiveAt).toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Package className="h-3 w-3" />
                        {device.itemCount} items
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (confirm('Remove this device?')) removeDevice.mutate(device.deviceId);
                  }}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collected Items */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <Package className="h-4 w-4 text-muted-foreground" />
          Recent Collected Items
        </h3>

        {itemsLoading ? (
          <div className="mt-4 flex justify-center py-8">
            <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : !items?.length ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No items collected yet. Browse Pinterest with the extension active to start collecting.
          </p>
        ) : (
          <div className="mt-4 overflow-hidden rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-2.5 text-left font-medium text-muted-foreground">Type</th>
                  <th className="px-4 py-2.5 text-left font-medium text-muted-foreground">Content</th>
                  <th className="px-4 py-2.5 text-left font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-2.5 text-left font-medium text-muted-foreground">Collected</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-b-0 hover:bg-muted/30">
                    <td className="px-4 py-2.5">
                      <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${ITEM_TYPE_COLORS[item.itemType] ?? 'bg-muted text-muted-foreground'}`}>
                        {ITEM_TYPE_LABELS[item.itemType] ?? item.itemType}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-4 py-2.5">
                      {item.itemType === 'keyword' ? (
                        item.rawData?.keyword
                      ) : (
                        <a
                          href={item.pinterestUrl?.startsWith('https://') ? item.pinterestUrl : undefined}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline"
                        >
                          {item.itemType === 'pin'
                            ? item.rawData?.title || item.rawData?.altText || 'Pin'
                            : `${item.rawData?.name || 'Board'}${item.rawData?.pinCount ? ` (${item.rawData.pinCount} pins)` : ''}`}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-2.5 capitalize text-muted-foreground">{item.status}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
