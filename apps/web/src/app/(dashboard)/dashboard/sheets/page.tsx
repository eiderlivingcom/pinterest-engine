'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  FileSpreadsheet,
  Link2,
  Link2Off,
  RefreshCw,
  Download,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRightLeft,
  Power,
  PowerOff,
  FileText,
  Trash2,
} from 'lucide-react';

interface SheetsConnection {
  id: number;
  workspaceId: number;
  connectionId: number;
  spreadsheetId: string;
  spreadsheetName: string;
  syncDirection: string;
  isActive: boolean;
  lastSyncedAt: string | null;
  createdAt: string;
}

interface SyncLog {
  id: number;
  connectionId: number;
  direction: string;
  rowsProcessed: number;
  rowsCreated: number;
  rowsUpdated: number;
  errors: any;
  createdAt: string;
}

interface ExportResult {
  exportType: string;
  campaignId: number;
  campaignName: string;
  rowCount: number;
  headers: string[];
  preview: any[][];
  spreadsheetId: string | null;
  status: string;
}

export default function GoogleSheetsPage() {
  const [connections, setConnections] = useState<SheetsConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'connections' | 'export' | 'import'>('connections');

  // Connect form
  const [connectForm, setConnectForm] = useState({ spreadsheetId: '', connectionId: '', spreadsheetName: '' });
  const [connecting, setConnecting] = useState(false);

  // Export form
  const [exportForm, setExportForm] = useState({ campaignId: '', exportType: 'keywords', spreadsheetId: '' });
  const [exporting, setExporting] = useState(false);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);

  // Import form
  const [importForm, setImportForm] = useState({ campaignId: '', spreadsheetId: '', sheetName: '' });
  const [importing, setImporting] = useState(false);

  // Sync logs
  const [selectedConnId, setSelectedConnId] = useState<number | null>(null);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const loadConnections = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get<SheetsConnection[]>('/sheets/connections');
      setConnections(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load connections');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConnections();
  }, [loadConnections]);

  const handleConnect = async () => {
    if (!connectForm.spreadsheetId || !connectForm.connectionId) return;
    setConnecting(true);
    setError('');
    try {
      await api.post('/sheets/connect', {
        spreadsheetId: connectForm.spreadsheetId,
        connectionId: parseInt(connectForm.connectionId, 10),
        spreadsheetName: connectForm.spreadsheetName || undefined,
      });
      setConnectForm({ spreadsheetId: '', connectionId: '', spreadsheetName: '' });
      await loadConnections();
    } catch (err: any) {
      setError(err.message || 'Failed to connect sheet');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async (id: number) => {
    try {
      await api.delete(`/sheets/connections/${id}`);
      await loadConnections();
    } catch (err: any) {
      setError(err.message || 'Failed to disconnect');
    }
  };

  const handleToggleActive = async (id: number) => {
    try {
      await api.patch(`/sheets/connections/${id}/toggle`, {});
      await loadConnections();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle');
    }
  };

  const handleUpdateDirection = async (id: number, direction: string) => {
    try {
      await api.patch(`/sheets/connections/${id}/direction`, { direction });
      await loadConnections();
    } catch (err: any) {
      setError(err.message || 'Failed to update direction');
    }
  };

  const handleExport = async () => {
    if (!exportForm.campaignId || !exportForm.exportType) return;
    setExporting(true);
    setError('');
    setExportResult(null);
    try {
      const result = await api.post<ExportResult>('/sheets/export', {
        campaignId: parseInt(exportForm.campaignId, 10),
        exportType: exportForm.exportType,
        spreadsheetId: exportForm.spreadsheetId || undefined,
      });
      setExportResult(result);
    } catch (err: any) {
      setError(err.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    if (!importForm.campaignId || !importForm.spreadsheetId) return;
    setImporting(true);
    setError('');
    try {
      await api.post('/sheets/import', {
        campaignId: parseInt(importForm.campaignId, 10),
        spreadsheetId: importForm.spreadsheetId,
        sheetName: importForm.sheetName || undefined,
      });
    } catch (err: any) {
      setError(err.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const loadSyncLogs = async (connId: number) => {
    setSelectedConnId(connId);
    setLogsLoading(true);
    try {
      const logs = await api.get<SyncLog[]>(`/sheets/connections/${connId}/logs`);
      setSyncLogs(logs);
    } catch (err: any) {
      setError(err.message || 'Failed to load logs');
    } finally {
      setLogsLoading(false);
    }
  };

  const tabs = [
    { key: 'connections' as const, label: 'Connections', icon: Link2 },
    { key: 'export' as const, label: 'Export', icon: Download },
    { key: 'import' as const, label: 'Import', icon: Upload },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Google Sheets</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect spreadsheets, export campaign data, and import keywords
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
          <button onClick={() => setError('')} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      <div className="flex gap-1 rounded-lg bg-muted p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'connections' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-3 text-sm font-medium">Connect a Spreadsheet</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Spreadsheet ID"
                value={connectForm.spreadsheetId}
                onChange={(e) => setConnectForm({ ...connectForm, spreadsheetId: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Drive Connection ID"
                value={connectForm.connectionId}
                onChange={(e) => setConnectForm({ ...connectForm, connectionId: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Sheet name (optional)"
                value={connectForm.spreadsheetName}
                onChange={(e) => setConnectForm({ ...connectForm, spreadsheetName: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={handleConnect}
              disabled={connecting || !connectForm.spreadsheetId || !connectForm.connectionId}
              className="mt-3 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              Connect Sheet
            </button>
          </div>

          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : connections.length === 0 ? (
            <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border">
              <div className="text-center">
                <FileSpreadsheet className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">No sheets connected yet</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {connections.map((conn) => (
                <div key={conn.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="text-sm font-medium">{conn.spreadsheetName}</p>
                        <p className="text-xs text-muted-foreground">ID: {conn.spreadsheetId}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          conn.isActive
                            ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                            : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                        }`}
                      >
                        {conn.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={conn.syncDirection}
                        onChange={(e) => handleUpdateDirection(conn.id, e.target.value)}
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                      >
                        <option value="export">Export</option>
                        <option value="import">Import</option>
                        <option value="both">Both</option>
                      </select>
                      <button
                        onClick={() => handleToggleActive(conn.id)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        title={conn.isActive ? 'Disable' : 'Enable'}
                      >
                        {conn.isActive ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => loadSyncLogs(conn.id)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        title="View sync logs"
                      >
                        <FileText className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDisconnect(conn.id)}
                        className="rounded-md p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950"
                        title="Disconnect"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {conn.lastSyncedAt && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Last synced: {new Date(conn.lastSyncedAt).toLocaleString()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {selectedConnId && (
            <div className="rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-medium">Sync Logs</h3>
                <button onClick={() => setSelectedConnId(null)} className="text-xs text-muted-foreground hover:text-foreground">
                  Close
                </button>
              </div>
              {logsLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              ) : syncLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No sync logs yet</p>
              ) : (
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="pb-2 pr-3">Date</th>
                        <th className="pb-2 pr-3">Direction</th>
                        <th className="pb-2 pr-3">Processed</th>
                        <th className="pb-2 pr-3">Created</th>
                        <th className="pb-2 pr-3">Updated</th>
                        <th className="pb-2">Errors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {syncLogs.map((log) => (
                        <tr key={log.id} className="border-b border-border/50">
                          <td className="py-2 pr-3">{new Date(log.createdAt).toLocaleString()}</td>
                          <td className="py-2 pr-3">
                            <span className="inline-flex items-center gap-1">
                              <ArrowRightLeft className="h-3 w-3" /> {log.direction}
                            </span>
                          </td>
                          <td className="py-2 pr-3">{log.rowsProcessed}</td>
                          <td className="py-2 pr-3">{log.rowsCreated}</td>
                          <td className="py-2 pr-3">{log.rowsUpdated}</td>
                          <td className="py-2">{log.errors ? 'Yes' : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'export' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-3 text-sm font-medium">Export Campaign Data</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="number"
                placeholder="Campaign ID"
                value={exportForm.campaignId}
                onChange={(e) => setExportForm({ ...exportForm, campaignId: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <select
                value={exportForm.exportType}
                onChange={(e) => setExportForm({ ...exportForm, exportType: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="keywords">Keywords</option>
                <option value="pins">Pins</option>
                <option value="analytics">Analytics</option>
                <option value="full">Full Export</option>
              </select>
              <input
                type="text"
                placeholder="Spreadsheet ID (optional)"
                value={exportForm.spreadsheetId}
                onChange={(e) => setExportForm({ ...exportForm, spreadsheetId: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={handleExport}
              disabled={exporting || !exportForm.campaignId}
              className="mt-3 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export
            </button>
          </div>

          {exportResult && (
            <div className="rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <h3 className="text-sm font-medium">Export Result</h3>
              </div>
              <div className="mb-3 grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Campaign</p>
                  <p className="font-medium">{exportResult.campaignName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Type</p>
                  <p className="font-medium capitalize">{exportResult.exportType}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Rows</p>
                  <p className="font-medium">{exportResult.rowCount}</p>
                </div>
              </div>
              {exportResult.preview.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        {exportResult.headers.map((h, i) => (
                          <th key={i} className="pb-2 pr-3">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {exportResult.preview.map((row, ri) => (
                        <tr key={ri} className="border-b border-border/50">
                          {row.map((cell: any, ci: number) => (
                            <td key={ci} className="max-w-[200px] truncate py-2 pr-3">
                              {String(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {exportResult.rowCount > 5 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Showing 5 of {exportResult.rowCount} rows
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'import' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-3 text-sm font-medium">Import Keywords from Google Sheets</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="number"
                placeholder="Campaign ID"
                value={importForm.campaignId}
                onChange={(e) => setImportForm({ ...importForm, campaignId: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Spreadsheet ID"
                value={importForm.spreadsheetId}
                onChange={(e) => setImportForm({ ...importForm, spreadsheetId: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Sheet name (optional)"
                value={importForm.sheetName}
                onChange={(e) => setImportForm({ ...importForm, sheetName: e.target.value })}
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={handleImport}
              disabled={importing || !importForm.campaignId || !importForm.spreadsheetId}
              className="mt-3 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Import Keywords
            </button>
          </div>

          <div className="rounded-lg border border-dashed border-border p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 text-amber-500" />
              <div className="text-sm">
                <p className="font-medium">Google Sheets API Required</p>
                <p className="mt-1 text-muted-foreground">
                  To import and export data to Google Sheets, configure your Google API credentials
                  (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET) in the environment. First connect
                  Google Drive in the Drive page, then link spreadsheets here.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
