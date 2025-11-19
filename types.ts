export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'alert' | 'success' | 'error';
}

export interface EvidenceFile {
  id: string;
  blob: Blob;
  url: string;
  filename: string;
  type: 'pre_trigger' | 'ongoing' | 'report';
  timestamp: string;
}

export enum SystemState {
  IDLE = 'IDLE',
  LISTENING = 'LISTENING',
  TRIGGERED = 'TRIGGERED',
  LOCKED = 'LOCKED'
}

export interface GeoLocation {
  lat: number;
  lon: number;
  source: string;
}