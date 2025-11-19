
import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface LogConsoleProps {
  logs: LogEntry[];
}

export const LogConsole: React.FC<LogConsoleProps> = ({ logs }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  // Helper to extract time from IST string "DD/MM/YYYY HH:mm:ss"
  const getTimeFromIST = (istString: string) => {
    const parts = istString.split(' ');
    return parts.length > 1 ? parts[1] : istString;
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-inner">
      <div className="bg-slate-800 px-4 py-2 text-xs font-mono text-slate-400 border-b border-slate-700 flex justify-between items-center">
        <span>TERMINAL_OUTPUT // IST_ZONE</span>
        <div className="flex gap-1">
          <div className="w-2 h-2 rounded-full bg-slate-600"></div>
          <div className="w-2 h-2 rounded-full bg-slate-600"></div>
        </div>
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 font-mono text-sm space-y-2 scrollbar-thin scrollbar-thumb-slate-700"
      >
        {logs.length === 0 && (
          <div className="text-slate-600 italic">System initializing... Waiting for logs.</div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3 break-all">
            <span className="text-slate-500 text-xs whitespace-nowrap pt-0.5">
              [{getTimeFromIST(log.timestamp)}]
            </span>
            <span className={`
              ${log.type === 'info' ? 'text-slate-300' : ''}
              ${log.type === 'alert' ? 'text-red-400 font-bold' : ''}
              ${log.type === 'success' ? 'text-green-400' : ''}
              ${log.type === 'error' ? 'text-orange-400' : ''}
            `}>
              {log.type === 'alert' && '⚠ '}
              {log.message}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
