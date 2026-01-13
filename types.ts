
export enum AppTab {
  GARDEN = 'GARDEN',
  GENERATE = 'GENERATE',
  EDIT = 'EDIT',
  VIDEO = 'VIDEO',
  CHAT = 'CHAT'
}

export interface Message {
  role: 'user' | 'model';
  text: string;
}

export interface GeneratedImage {
  url: string;
  timestamp: number;
}
