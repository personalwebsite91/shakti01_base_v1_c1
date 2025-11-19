import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SystemState, EvidenceFile, GeoLocation } from './types';
import { 
  HOTWORDS, 
  DEMOLISH_WORD, 
  ROLLING_BUFFER_SECONDS, 
  CHUNK_DURATION_MS, 
  EVENT_DURATION_CHUNKS, 
  IWindow, 
  KESAV_MESSAGE, 
  KESAV_RANDOM_MESSAGES 
} from './constants';
import { speakMessage } from './services/tts';
import { StatusPanel } from './components/StatusPanel';
import { UploadList } from './components/UploadList';
import { DeviceLockOverlay } from './components/DeviceLockOverlay';
import { Button } from './components/Button';

// Helper for IST Timestamp
const getISTTimestamp = () => {
  return new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).replace(',', ''); // Format: DD/MM/YYYY HH:mm:ss
};

// Helper to find best supported MIME type, preferring MP4
const getSupportedMimeType = () => {
  const types = [
    'audio/mp4',             // Safari / Newer Chrome
    'audio/webm;codecs=opus', // Standard Web
    'audio/webm',
    'audio/ogg'
  ];
  for (const type of types) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
};

const App: React.FC = () => {
  const [systemState, setSystemState] = useState<SystemState>(SystemState.IDLE);
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [showStartOverlay, setShowStartOverlay] = useState(false);

  // Refs for mutable state
  const systemStateRef = useRef<SystemState>(SystemState.IDLE); // Critical for ASR callback access
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<any>(null);
  const rollingBufferRef = useRef<{ timestamp: number, data: Blob }[]>([]);
  const stopEventLoopRef = useRef<(() => void) | null>(null);
  
  // Incident Metadata Refs
  const currentEventId = useRef<string | null>(null);
  const eventStartTime = useRef<string | null>(null);

  // Keep Ref in sync with State
  useEffect(() => {
    systemStateRef.current = systemState;
  }, [systemState]);

  // --- Location Service ---
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.watchPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
            source: 'gps'
          });
        },
        (err) => {
          // Fallback location matching Python script
          setLocation({ lat: 13.6288, lon: 79.4192, source: 'fallback' });
        }
      );
    } else {
      setLocation({ lat: 13.6288, lon: 79.4192, source: 'fallback' });
    }
  }, []);

  // --- Random Kesav Voice Intervention (Confuser) ---
  useEffect(() => {
    let intervalId: any;
    if (systemState === SystemState.LOCKED) {
      // Randomly speak every 8-15 seconds
      intervalId = setInterval(() => {
        const randomMsg = KESAV_RANDOM_MESSAGES[Math.floor(Math.random() * KESAV_RANDOM_MESSAGES.length)];
        console.log(`[Voice Intervention] ${randomMsg}`);
        speakMessage(randomMsg);
      }, 8000 + Math.random() * 7000);
    }
    return () => clearInterval(intervalId);
  }, [systemState]);


  // --- File Saving & Incident Reporting ---
  const saveBlobAsFile = useCallback((blob: Blob, type: 'pre_trigger' | 'ongoing', index: number, eventId: string) => {
    // Determine extension based on blob type or default logic
    let ext = 'webm';
    if (blob.type.includes('mp4')) ext = 'mp4';
    else if (blob.type.includes('ogg')) ext = 'ogg';

    const timestamp = getISTTimestamp();
    const filename = `${eventId}_chunk${index}.${ext}`;
    
    const url = URL.createObjectURL(blob);

    const newFile: EvidenceFile = {
      id: Math.random().toString(36).substr(2, 9),
      blob,
      url,
      filename,
      type,
      timestamp
    };

    setFiles(prev => [newFile, ...prev]);
  }, []);

  const generateIncidentReport = useCallback((endTime: string) => {
    if (!currentEventId.current || !eventStartTime.current) return;

    const reportData = {
      incidentId: currentEventId.current,
      status: "RESOLVED",
      startTime: eventStartTime.current,
      endTime: endTime,
      location: location || { lat: 0, lon: 0, source: "unknown" },
      generatedAt: getISTTimestamp(),
      deviceInfo: navigator.userAgent,
      systemVersion: "Shakti-Web-2.0"
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const filename = `INCIDENT_REPORT_${currentEventId.current}.json`;
    const url = URL.createObjectURL(blob);

    const reportFile: EvidenceFile = {
      id: Math.random().toString(36).substr(2, 9),
      blob,
      url,
      filename,
      type: 'report',
      timestamp: getISTTimestamp()
    };

    setFiles(prev => [reportFile, ...prev]);
    console.log("Incident Report Generated");
  }, [location]);

  // --- Event Handling ---
  const startEventRecording = useCallback(async (eventId: string) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      const options = mimeType ? { mimeType } : undefined;
      
      const recorder = new MediaRecorder(stream, options);
      let chunkIndex = 1; // Chunk 0 is pre-trigger

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          saveBlobAsFile(e.data, 'ongoing', chunkIndex, eventId);
          chunkIndex++;
          
          if (chunkIndex > EVENT_DURATION_CHUNKS) {
            recorder.stop();
          }
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        console.log(`Event ${eventId} capture sequence finished.`);
      };

      // Record in slices of CHUNK_DURATION_MS
      recorder.start(CHUNK_DURATION_MS); 
      console.log("Emergency recording active...");
      
      // Store cleanup function
      stopEventLoopRef.current = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };

    } catch (err) {
      console.error(`Event Rec Error: ${err}`);
    }
  }, [saveBlobAsFile]);

  const triggerEmergency = useCallback(() => {
    // Check ref current state to avoid re-entry
    if (systemStateRef.current === SystemState.TRIGGERED || systemStateRef.current === SystemState.LOCKED) return;
    
    const eventId = Math.random().toString(36).substr(2, 8);
    currentEventId.current = eventId;
    eventStartTime.current = getISTTimestamp();

    setSystemState(SystemState.TRIGGERED);
    console.log("🚨 WAKE WORD DETECTED!");
    
    // 1. Lock Device
    setSystemState(SystemState.LOCKED);

    // 2. Play Kesav Voice
    speakMessage(KESAV_MESSAGE);

    // 3. Save Pre-Trigger Buffer (Chunk 0)
    if (rollingBufferRef.current.length > 0) {
        // Combine all blobs in buffer
        const allBlobs = rollingBufferRef.current.map(item => item.data);
        const mimeType = getSupportedMimeType() || 'audio/webm';
        const combinedBlob = new Blob(allBlobs, { type: mimeType });
        saveBlobAsFile(combinedBlob, 'pre_trigger', 0, eventId);
    }

    // 4. Stop Rolling Recorder (to free up mic for the event recorder)
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    // 5. Start Ongoing Recording
    setTimeout(() => {
      startEventRecording(eventId);
    }, 200);

  }, [saveBlobAsFile, startEventRecording]);

  // Handle manual unlock via voice command
  const handleUnlock = useCallback(() => {
    const endTime = getISTTimestamp();
    
    // Generate the JSON report before clearing state
    generateIncidentReport(endTime);

    setSystemState(SystemState.IDLE);
    console.log("DEMOLISH code accepted. System Unlocked.");
    window.speechSynthesis.cancel(); // Stop any ongoing TTS
    
    // Stop event recording if happening
    if (stopEventLoopRef.current) {
      stopEventLoopRef.current();
      stopEventLoopRef.current = null;
    }
  }, [generateIncidentReport]);

  // --- Core Listening Logic (Rolling Buffer) ---
  const startListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      console.log(`Microphone acquired. Using Format: ${mimeType || 'default'}`);

      // 1. Setup MediaRecorder for Rolling Buffer
      const options = mimeType ? { mimeType } : undefined;
      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
              const now = Date.now();
              rollingBufferRef.current.push({ timestamp: now, data: e.data });
              
              // Maintain Rolling Window (30s)
              const cutoff = now - (ROLLING_BUFFER_SECONDS * 1000);
              rollingBufferRef.current = rollingBufferRef.current.filter(item => item.timestamp > cutoff);
          }
      };

      // Slice every 1 second for granular buffer
      recorder.start(1000);

      // 2. Setup Speech Recognition
      const win = window as unknown as IWindow;
      const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              const transcript = event.results[i][0].transcript.trim().toLowerCase();
              console.log(`ASR: "${transcript}"`);
              
              const current = systemStateRef.current;

              // LOGIC BRANCHING BASED ON STATE
              if (current === SystemState.LOCKED) {
                 // Only listen for safety word
                 if (transcript.includes(DEMOLISH_WORD)) {
                   handleUnlock();
                 }
              } else {
                // Normal Listening
                const matched = HOTWORDS.some(hw => transcript.includes(hw));
                if (matched) {
                  triggerEmergency();
                }
              }
            }
          }
        };

        recognition.onerror = (event: any) => {
           if (event.error !== 'no-speech' && event.error !== 'aborted') {
               console.warn("Speech error:", event.error);
           }
        };

        // Auto-restart recognition if it stops
        recognition.onend = () => {
           // We want ASR to run in LISTENING AND LOCKED states
           const current = systemStateRef.current;
           if (current === SystemState.LISTENING || current === SystemState.LOCKED) {
               try { recognition.start(); } catch {}
           }
        };

        recognition.start();
        recognitionRef.current = recognition;
      } else {
        console.error('Web Speech API not supported in this browser.');
      }

      setSystemState(SystemState.LISTENING);
      setShowStartOverlay(false);

    } catch (err) {
      console.error(`Start Error: ${err}`);
      setShowStartOverlay(true);
    }
  }, [triggerEmergency, handleUnlock]);

  // Stop everything
  const stopListening = useCallback(() => {
    setSystemState(SystemState.IDLE);
    
    if (recognitionRef.current) recognitionRef.current.stop();
    
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
    }

    if (stopEventLoopRef.current) {
        stopEventLoopRef.current();
        stopEventLoopRef.current = null;
    }
    
    console.log('System Stopped.');
  }, []);

  // --- Auto-Start Effect ---
  useEffect(() => {
    startListening();
    return () => {
        stopListening();
    };
  }, [startListening, stopListening]); 

  const handleTestKesav = () => {
      speakMessage(KESAV_MESSAGE);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-red-500/30">
      
      {/* Interaction Overlay for Autoplay Policy */}
      {showStartOverlay && systemState === SystemState.IDLE && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center backdrop-blur-sm">
            <div className="bg-slate-900 p-8 rounded-2xl border border-slate-700 shadow-2xl max-w-md text-center">
                <h2 className="text-2xl font-bold text-white mb-2">System Initialization</h2>
                <p className="text-slate-400 mb-6">Browser security requires user interaction to access microphone and audio.</p>
                <Button onClick={() => startListening()} className="w-full py-3 text-lg">
                    Activate Shakti System
                </Button>
            </div>
        </div>
      )}

      {systemState === SystemState.LOCKED && (
        <DeviceLockOverlay />
      )}

      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex justify-between items-center sticky top-0 z-10 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-red-600 to-red-800 rounded-lg flex items-center justify-center shadow-lg shadow-red-900/30">
             <span className="text-xl font-black text-white">Sh</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white leading-none tracking-tight">SHakti-Web</h1>
            <span className="text-xs text-slate-500 font-mono">AUTO-MODE ACTIVE // v2.1</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <Button variant="secondary" onClick={handleTestKesav} className="text-xs px-3 py-1.5">
            Test Voice
          </Button>
        </div>
      </header>

      <main className="container mx-auto p-6 h-[calc(100vh-80px)]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
            
            {/* Left Column: Controls & Status */}
            <div className="flex flex-col gap-6">
                <StatusPanel 
                    systemState={systemState} 
                    location={location}
                    toggleListening={systemState === SystemState.IDLE ? startListening : stopListening}
                />
                
                <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 flex-1 flex flex-col justify-center items-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-lg font-medium text-slate-300">System Ready</h3>
                        <p className="text-sm text-slate-500 max-w-xs mx-auto mt-2">
                            Background monitoring active. Audio is being buffered locally in secure memory.
                        </p>
                    </div>
                </div>
            </div>

            {/* Right Column: Evidence Locker (Full Height) */}
            <div className="h-full">
                <UploadList files={files} />
            </div>

        </div>
      </main>
    </div>
  );
};

export default App;