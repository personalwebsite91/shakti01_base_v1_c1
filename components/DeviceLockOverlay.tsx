
import React, { useEffect, useState } from 'react';

interface DeviceLockOverlayProps {
  // Internal simulation state used for UI
}

type StatusStep = 'pending' | 'active' | 'done';

export const DeviceLockOverlay: React.FC<DeviceLockOverlayProps> = () => {
  const [currentTime, setCurrentTime] = useState('');
  
  // Simulation States for Visual Feedback
  const [gpsStatus, setGpsStatus] = useState<StatusStep>('active');
  const [audioStatus, setAudioStatus] = useState<StatusStep>('pending');
  const [contactStatus, setContactStatus] = useState<StatusStep>('pending');

  useEffect(() => {
    // 1. IST Clock Updater
    const timeInterval = setInterval(() => {
      const now = new Date().toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: true,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      setCurrentTime(now);
    }, 1000);

    // 2. Simulate Status Progression (Visual Only)
    // T+2s: GPS Locked, Start Audio
    const t1 = setTimeout(() => {
      setGpsStatus('done');
      setAudioStatus('active');
    }, 2500);

    // T+5s: Audio Uploaded, Start Contacts
    const t2 = setTimeout(() => {
      setAudioStatus('done');
      setContactStatus('active');
    }, 6000);

    // T+8s: Contacts Notified
    const t3 = setTimeout(() => {
      setContactStatus('done');
    }, 9000);

    return () => {
      clearInterval(timeInterval);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const StatusItem = ({ label, status }: { label: string, status: StatusStep }) => (
    <div className={`flex items-center justify-between p-3 rounded-lg border ${
      status === 'active' ? 'bg-red-900/30 border-red-500/50' : 
      status === 'done' ? 'bg-green-900/20 border-green-500/30' : 
      'bg-slate-900/40 border-slate-800'
    } transition-all duration-500`}>
      <span className={`font-mono text-sm font-bold ${
        status === 'active' ? 'text-red-200' : 
        status === 'done' ? 'text-green-400' : 
        'text-slate-500'
      }`}>{label}</span>
      
      <div className="flex items-center">
        {status === 'pending' && <span className="text-xs text-slate-600">WAITING</span>}
        {status === 'active' && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-red-300 animate-pulse">PROCESSING</span>
            <span className="w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
          </div>
        )}
        {status === 'done' && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-green-400">CONFIRMED</span>
            <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-6 text-center select-none cursor-none overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-red-900/20 via-black to-black animate-pulse"></div>
      <div className="absolute top-0 left-0 w-full h-1 bg-red-600 shadow-[0_0_10px_#ef4444]"></div>
      <div className="absolute bottom-0 left-0 w-full h-1 bg-red-600 shadow-[0_0_10px_#ef4444]"></div>
      
      {/* Main Card */}
      <div className="relative max-w-lg w-full bg-slate-950 border border-red-600/30 rounded-xl p-8 shadow-2xl shadow-red-900/20">
        
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4 border border-red-500/50 animate-pulse">
            <svg className="w-8 h-8 text-red-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          </div>
          <h1 className="text-4xl font-black text-red-500 tracking-tighter mb-1 uppercase">System Locked</h1>
          <p className="text-red-200/70 text-sm font-mono tracking-widest">EMERGENCY PROTOCOL BETA-9</p>
        </div>

        {/* Clock */}
        <div className="mb-8 bg-black/50 border border-slate-800 rounded-lg py-3">
            <div className="text-slate-400 text-xs font-mono mb-1">INDIAN STANDARD TIME</div>
            <div className="text-3xl font-mono font-bold text-white tracking-widest">{currentTime || '--:--:--'}</div>
        </div>

        {/* Status Checklist */}
        <div className="space-y-3 mb-8 text-left">
          <StatusItem label="GPS TELEMETRY" status={gpsStatus} />
          <StatusItem label="AUDIO STREAM" status={audioStatus} />
          <StatusItem label="EMERGENCY CONTACTS" status={contactStatus} />
        </div>

        {/* Footer / Unlock Hint */}
        <div className="border-t border-slate-800 pt-6">
           <div className="flex items-center justify-center gap-2 mb-2">
             <div className="w-2 h-2 bg-red-500 rounded-full animate-ping"></div>
             <span className="text-xs text-red-400 font-bold uppercase animate-pulse">Microphone Active</span>
           </div>
           <p className="text-slate-500 text-xs font-mono">
             VERBAL AUTHORIZATION REQUIRED TO DISARM
           </p>
        </div>
      </div>

      {/* Case ID watermark */}
      <div className="absolute bottom-6 right-6 text-slate-800 font-black text-6xl opacity-20 pointer-events-none">
        CASE-404
      </div>
    </div>
  );
};
