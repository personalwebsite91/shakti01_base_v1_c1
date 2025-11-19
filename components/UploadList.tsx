import React from 'react';
import { EvidenceFile } from '../types';

interface UploadListProps {
  files: EvidenceFile[];
}

export const UploadList: React.FC<UploadListProps> = ({ files }) => {
  
  const getTimeFromIST = (istString: string) => {
    const parts = istString.split(' ');
    return parts.length > 1 ? parts[1] : istString;
  };

  return (
    <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6 backdrop-blur-sm h-full flex flex-col shadow-xl">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
        </svg>
        <span>Evidence Locker</span>
        <span className="bg-slate-700 text-xs px-2 py-0.5 rounded-full text-slate-300 border border-slate-600">{files.length}</span>
      </h3>
      
      <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-slate-700">
        {files.length === 0 && (
          <div className="text-center py-20 text-slate-600 border-2 border-dashed border-slate-700/50 rounded-lg bg-slate-900/20">
            <div className="text-4xl mb-2">📂</div>
            <div>No evidence recorded yet</div>
            <div className="text-xs mt-1">Audio and reports will appear here</div>
          </div>
        )}
        
        {files.map((file) => (
          <div key={file.id} className="bg-slate-900 border border-slate-700 p-4 rounded-lg flex justify-between items-center group hover:border-blue-500/50 transition-colors shadow-sm">
            <div className="overflow-hidden flex items-center gap-3">
              {/* Icon based on file type */}
              <div className={`p-2 rounded-lg ${file.type === 'report' ? 'bg-purple-500/10 text-purple-400' : 'bg-blue-500/10 text-blue-400'}`}>
                {file.type === 'report' ? (
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                ) : (
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
                )}
              </div>

              <div>
                <div className="text-sm font-bold text-slate-200 truncate max-w-[180px]">{file.filename}</div>
                <div className="flex gap-2 text-xs mt-1 items-center">
                  <span className="text-slate-500 font-mono">[{getTimeFromIST(file.timestamp)}]</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                    file.type === 'pre_trigger' ? 'bg-amber-900/50 text-amber-200 border border-amber-800' : 
                    file.type === 'report' ? 'bg-purple-900/50 text-purple-200 border border-purple-800' :
                    'bg-blue-900/50 text-blue-200 border border-blue-800'
                  }`}>
                    {file.type === 'report' ? 'INCIDENT REPORT' : file.type.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>
            
            <a 
              href={file.url} 
              download={file.filename}
              className="ml-4 p-2.5 bg-slate-800 hover:bg-blue-600 text-slate-400 hover:text-white rounded-lg transition-all duration-200 hover:shadow-lg hover:scale-105"
              title={`Download ${file.type === 'report' ? 'Report' : 'Audio'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};