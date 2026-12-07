export type MessageType =
  | 'LOGIN'
  | 'LOGOUT'
  | 'GET_STATE'
  | 'SET_CAMPAIGN'
  | 'COLLECT_ITEM'
  | 'COLLECT_ITEMS'
  | 'SYNC_ITEMS'
  | 'GET_CAMPAIGNS'
  | 'GET_PUBLISH_QUEUE'
  | 'GET_NEXT_PUBLISH_ITEM'
  | 'REPORT_PUBLISH_RESULT'
  | 'START_PUBLISHING_SESSION'
  | 'STOP_PUBLISHING_SESSION';

export interface Message {
  type: MessageType;
  payload?: any;
}

export interface MessageResponse {
  success: boolean;
  data?: any;
  error?: string;
}

export function sendMessage(message: Message): Promise<MessageResponse> {
  return chrome.runtime.sendMessage(message);
}
