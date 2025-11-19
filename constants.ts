
export const HOTWORDS = ["hey", "mom", "help", "somu"];
export const DEMOLISH_WORD = "demolish";
export const ROLLING_BUFFER_SECONDS = 30;
export const CHUNK_DURATION_MS = 15000; // 15 seconds per chunk as per Python script
export const EVENT_DURATION_CHUNKS = 4; 
export const KESAV_MESSAGE = "Attention: Emergency detected. Police have been notified. Location is being tracked.";
export const KESAV_RANDOM_MESSAGES = [
  "System locked. Access denied.",
  "Location upload complete.",
  "Backup requested.",
  "Do not attempt to turn off the device.",
  "Camera recording started."
];

// Web Speech API types helper
export interface IWindow extends Window {
  webkitSpeechRecognition: any;
  SpeechRecognition: any;
}
