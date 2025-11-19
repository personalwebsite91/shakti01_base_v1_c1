
import React from 'react';
import { SystemState, GeoLocation } from '../types';
import { HOTWORDS } from '../constants';

interface StatusPanelProps {
  systemState: SystemState;
  location: GeoLocation | null;
  toggleListening: () => void;
}

export const StatusPanel: React.FC<StatusPanelProps> = ({ 
  systemState, 
  location, 
  toggleListening 
}) => {
  
  const isListening = systemState === SystemState.LISTENING || systemState === SystemState.TRIGGERED;
  
  return (
    <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6 backdrop-blur-sm">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">System Status</h2>
          <div className="flex items-center gap-2 mt-2">
            <span className={`relative flex h-3 w-3`}>
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isListening ? 'bg-green-400' : 'bg-slate-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${isListening ? 'bg-green-500' : 'bg-slate-500'}`}></span>
            </span>
            <span className="text-sm font-medium text-slate-300">
              {systemState}
            </span>
          </div>
        </div>

        <button
          onClick={toggleListening}
          className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
            isListening 
              ? 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30' 
              : 'bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30'
          }`}
        >
          {isListening ? 'Stop System' : 'Re-Arm System'}
        </button>
      </div>

      <div className="space-y-4">
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
          <label className="text-xs text-slate-500 uppercase font-bold tracking-wider">Active Hotwords</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {HOTWORDS.map(word => (
              <span key={word} className="px-2 py-1 bg-slate-700 text-slate-200 text-xs rounded-md border border-slate-600">
                {word}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
          <label className="text-xs text-slate-500 uppercase font-bold tracking-wider">Location Telemetry</label>
          {location ? (
            <div className="mt-2 font-mono text-sm text-blue-300">
              <div>LAT: {location.lat.toFixed(4)}</div>
              <div>LON: {location.lon.toFixed(4)}</div>
              <div className="text-xs text-slate-500 mt-1">SRC: {location.source.toUpperCase()}</div>
            </div>
          ) : (
            <div className="mt-2 text-sm text-slate-500 italic">Acquiring GPS lock...</div>
          )}
        </div>
      </div>
    </div>
  );
};
