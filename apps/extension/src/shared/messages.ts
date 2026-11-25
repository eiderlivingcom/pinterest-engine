export type MessageType =
  | 'LOGIN'
  | 'LOGOUT'
  | 'GET_STATE'
  | 'SET_CAMPAIGN'
  | 'COLLECT_ITEM'
  | 'SYNC_ITEMS'
  | 'GET_CAMPAIGNS';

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
