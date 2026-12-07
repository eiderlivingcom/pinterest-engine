import { api, setStoredToken, getStoredToken } from '../shared/api';
import {
  getState,
  setState,
  getCollectedItems,
  clearCollectedItems,
  addCollectedItems,
  generateDeviceId,
} from '../shared/storage';
import type { Message, MessageResponse } from '../shared/messages';
import type { PublishQueueItem } from '../shared/storage';

chrome.runtime.onMessage.addListener(
  (message: Message, _sender, sendResponse: (response: MessageResponse) => void) => {
    handleMessage(message).then(sendResponse);
    return true;
  },
);

async function handleMessage(message: Message): Promise<MessageResponse> {
  try {
    switch (message.type) {
      case 'LOGIN':
        return await handleLogin(message.payload);
      case 'LOGOUT':
        return await handleLogout();
      case 'GET_STATE':
        return { success: true, data: await getState() };
      case 'SET_CAMPAIGN':
        return await handleSetCampaign(message.payload);
      case 'COLLECT_ITEM':
        return await handleCollectItem(message.payload);
      case 'COLLECT_ITEMS': {
        const count = await addCollectedItems(message.payload);
        updateBadge(count);
        return { success: true, data: { count } };
      }
      case 'SYNC_ITEMS':
        return await handleSyncItems();
      case 'GET_CAMPAIGNS':
        return await handleGetCampaigns();
      case 'GET_PUBLISH_QUEUE':
        return await handleGetPublishQueue();
      case 'GET_NEXT_PUBLISH_ITEM':
        return await handleGetNextPublishItem();
      case 'REPORT_PUBLISH_RESULT':
        return await handleReportPublishResult(message.payload);
      case 'START_PUBLISHING_SESSION':
        return await handleStartPublishing();
      case 'STOP_PUBLISHING_SESSION':
        return await handleStopPublishing();
      default:
        return { success: false, error: 'Unknown message type' };
    }
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

async function handleLogin(payload: { email: string; password: string }): Promise<MessageResponse> {
  const result = await api.post<{ accessToken: string; user: any }>('/auth/login', payload);
  await setStoredToken(result.accessToken);

  let state = await getState();
  if (!state.deviceId) {
    state = await setState({ deviceId: generateDeviceId() });
  }

  await registerDevice(state.deviceId!);
  await setState({ isAuthenticated: true });

  return { success: true, data: { user: result.user } };
}

async function handleLogout(): Promise<MessageResponse> {
  await setStoredToken(null);
  await setState({
    isAuthenticated: false,
    activeCampaignId: null,
    activeCampaignName: null,
    isPublishing: false,
    publishingProgress: null,
  });
  return { success: true };
}

async function handleSetCampaign(payload: { id: number; name: string }): Promise<MessageResponse> {
  await setState({ activeCampaignId: payload.id, activeCampaignName: payload.name });
  return { success: true };
}

async function handleCollectItem(payload: {
  type: 'keyword' | 'pin' | 'board';
  data: Record<string, any>;
  pinterestUrl?: string;
}): Promise<MessageResponse> {
  const count = await addCollectedItems([
    { ...payload, collectedAt: new Date().toISOString() },
  ]);

  updateBadge(count);
  return { success: true, data: { count } };
}

async function handleSyncItems(): Promise<MessageResponse> {
  const state = await getState();
  if (!state.isAuthenticated) return { success: false, error: 'Not authenticated' };
  if (!state.deviceId) return { success: false, error: 'No device ID' };

  const items = await getCollectedItems();
  if (items.length === 0) return { success: true, data: { synced: 0 } };

  if (!state.activeCampaignId) return { success: false, error: 'Choose a campaign first' };

  // Sent in batches to stay under the server's request size limit.
  const result = { synced: 0, keywords: 0 };
  for (let i = 0; i < items.length; i += 40) {
    const batch = await api.post<{ synced: number; keywords: number }>('/extension/items/sync', {
      deviceId: state.deviceId,
      campaignId: state.activeCampaignId,
      items: items.slice(i, i + 40),
    });
    result.synced += batch.synced;
    result.keywords += batch.keywords;
  }

  await clearCollectedItems();
  updateBadge(0);

  return { success: true, data: result };
}

async function handleGetCampaigns(): Promise<MessageResponse> {
  const campaigns = await api.get<any[]>('/campaigns');
  return { success: true, data: campaigns };
}

async function handleGetPublishQueue(): Promise<MessageResponse> {
  const items = await api.get<PublishQueueItem[]>('/extension/publish-queue');
  return { success: true, data: items };
}

async function handleGetNextPublishItem(): Promise<MessageResponse> {
  const item = await api.get<PublishQueueItem | null>('/extension/publish-queue/next');
  return { success: true, data: item };
}

async function handleReportPublishResult(payload: {
  queueItemId: number;
  success: boolean;
  pinterestPinId?: string;
  publishedUrl?: string;
  error?: string;
}): Promise<MessageResponse> {
  const result = await api.post('/extension/publish-queue/report', payload);
  const state = await getState();
  if (state.publishingProgress) {
    await setState({
      publishingProgress: {
        ...state.publishingProgress,
        current: state.publishingProgress.current + 1,
      },
    });
  }
  return { success: true, data: result };
}

async function handleStartPublishing(): Promise<MessageResponse> {
  const items = await api.get<PublishQueueItem[]>('/extension/publish-queue');
  const pendingCount = items.filter(
    (i) => i.status === 'queued' || i.status === 'scheduled',
  ).length;

  await setState({
    isPublishing: true,
    publishingProgress: { current: 0, total: pendingCount },
  });

  return { success: true, data: { total: pendingCount } };
}

async function handleStopPublishing(): Promise<MessageResponse> {
  await setState({ isPublishing: false, publishingProgress: null });
  return { success: true };
}

async function registerDevice(deviceId: string): Promise<void> {
  try {
    await api.post('/extension/devices', {
      deviceId,
      deviceName: `Chrome ${navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1] || ''}`.trim(),
      browser: 'chrome',
    });
  } catch {
    // device already registered
  }
}

function updateBadge(count: number): void {
  chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#DC0037' });
}

chrome.runtime.onInstalled.addListener(async () => {
  const token = await getStoredToken();
  if (token) {
    try {
      await api.get('/auth/me');
      await setState({ isAuthenticated: true });
    } catch {
      await setState({ isAuthenticated: false });
      await setStoredToken(null);
    }
  }
});
