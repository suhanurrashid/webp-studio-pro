import React from 'react';
import { 
  FileImage, 
  Trash2, 
  ArrowDownToLine, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Info,
  Layers,
  Sparkles
} from 'lucide-react';
import { ConversionItem } from '../types';

interface ConversionQueueProps {
  queue: ConversionItem[];
  clearQueueItem: (id: string) => void;
  clearAllQueue: () => void;
}

export const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const ConversionQueue: React.FC<ConversionQueueProps> = ({
  queue,
  clearQueueItem,
  clearAllQueue,
}) => {
  if (queue.length === 0) return null;

  const totalFiles = queue.length;
  const completedFiles = queue.filter(item => item.status === 'completed').length;
  const failedFiles = queue.filter(item => item.status === 'failed').length;
  const activeFiles = queue.filter(item => ['uploading', 'converting'].includes(item.status)).length;

  // Calculte batch progress
  // Let cumulative sum be weights of progress
  const totalProgress = queue.reduce((acc, item) => {
    if (item.status === 'completed') return acc + 100;
    if (item.status === 'failed') return acc + 100; // Count as full for progress tracking
    return acc + item.progress;
  }, 0);
  const overallProgressPercent = totalFiles > 0 ? Math.round(totalProgress / totalFiles) : 0;

  return (
    <div id="conversion-queue-container" className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 mb-4 border-b border-slate-100 gap-3">
        <div>
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <span>Active Batch Queue</span>
            <span className="text-xs font-normal py-0.5 px-2 bg-blue-50 text-blue-750 rounded-full">
              {completedFiles}/{totalFiles} Complete
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Track your ongoing, parallel conversions below.</p>
        </div>
        <button
          id="clear-queue-all-btn"
          type="button"
          onClick={clearAllQueue}
          disabled={activeFiles > 0}
          className={`text-xs select-none flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors ${
            activeFiles > 0 
              ? 'text-slate-350 bg-slate-50 cursor-not-allowed border-slate-100' 
              : 'text-rose-600 bg-white hover:bg-rose-50 hover:border-rose-200'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Queue</span>
        </button>
      </div>

      {/* Batch Overview Tracker */}
      {totalFiles > 0 && (
        <div id="batch-progress-meter" className="bg-slate-50 border border-slate-100 rounded-xl p-4 mb-5">
          <div className="flex justify-between items-center text-xs font-medium text-slate-700 mb-2">
            <span className="flex items-center gap-1.5">
              {activeFiles > 0 ? (
                <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              )}
              <span>{activeFiles > 0 ? 'Converting Batch...' : 'Batch Conversion Complete'}</span>
            </span>
            <span className={activeFiles > 0 ? 'text-blue-600 font-semibold' : 'text-emerald-700 font-semibold'}>
              {overallProgressPercent}%
            </span>
          </div>

          <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
            <div 
              id="batch-progress-bar"
              className={`h-full transition-all duration-300 ease-out rounded-full ${
                activeFiles > 0 ? 'bg-gradient-to-r from-blue-500 to-blue-700' : 'bg-emerald-650'
              }`}
              style={{ width: `${overallProgressPercent}%` }}
            />
          </div>

          <div className="flex gap-4 mt-3 text-[10px] text-slate-400 font-mono">
            {activeFiles > 0 && (
              <span>ACTIVE WORKERS: 3 PARALLEL SHARP.JS SHREDS</span>
            )}
            <span>SUCCESS: {completedFiles}</span>
            <span>FAILED: {failedFiles}</span>
          </div>
        </div>
      )}

      {/* Conversion List */}
      <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1">
        {queue.map((item) => {
          // Compute space savings
          let savings = null;
          if (item.convertedSize && item.convertedSize > 0) {
            savings = Math.max(0, Math.round(((item.originalSize - item.convertedSize) / item.originalSize) * 100));
          }

          return (
            <div 
              key={item.id} 
              className={`p-3.5 border rounded-xl flex items-center justify-between transition-all group ${
                item.status === 'completed' 
                  ? 'bg-emerald-50/20 border-emerald-100 hover:bg-emerald-50/40' 
                  : item.status === 'failed' 
                  ? 'bg-rose-50/20 border-rose-100 hover:bg-rose-50/40' 
                  : 'bg-slate-50/40 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className={`p-2 rounded-lg flex-shrink-0 ${
                  item.status === 'completed' 
                    ? 'bg-emerald-100/65 text-emerald-700' 
                    : item.status === 'failed' 
                    ? 'bg-rose-100/65 text-rose-700' 
                    : 'bg-blue-50 text-blue-600'
                }`}>
                  <FileImage className="w-5 h-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 justify-start">
                    <span className="text-sm font-medium text-slate-800 truncate block max-w-[180px] sm:max-w-xs">{item.name}</span>
                    <span className="text-[10px] font-mono text-slate-400 font-semibold px-1.5 py-0.5 rounded bg-slate-100">
                      {item.fileType.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                    <span>{formatBytes(item.originalSize)}</span>
                    <span>•</span>
                    
                    {item.status === 'completed' && item.convertedSize && (
                      <>
                        <span className="font-semibold text-emerald-700">WebP: {formatBytes(item.convertedSize)}</span>
                        <span>•</span>
                        <span className="inline-flex items-center text-xs font-semibold px-1.5 py-0.5 bg-emerald-100/70 text-emerald-800 rounded font-mono">
                          -{savings}% Saved
                        </span>
                      </>
                    )}

                    {['uploading', 'converting'].includes(item.status) && (
                      <span className="text-blue-600 animate-pulse font-medium">
                        {item.status === 'uploading' ? `Uploading... ${item.progress}%` : `Compiling WebP...`}
                      </span>
                    )}

                    {item.status === 'failed' && (
                      <span className="text-rose-600 font-medium">Conversion Failed</span>
                    )}
                  </div>

                  {/* Individual Mini Progress Bar during conversion */}
                  {['uploading', 'converting'].includes(item.status) && (
                    <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden max-w-[240px]">
                      <div 
                        className="bg-blue-600 h-full rounded-full transition-all duration-200" 
                        style={{ width: `${item.progress}%` }} 
                      />
                    </div>
                  )}

                  {/* Failure detailed description error */}
                  {item.status === 'failed' && item.error && (
                    <div className="flex items-center gap-1 text-[10px] text-rose-500 mt-1 max-w-[280px] truncate">
                      <AlertCircle className="w-3 h-3 flex-shrink-0" />
                      <span>{item.error}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions Side */}
              <div className="flex items-center gap-1.5 ml-2">
                {item.status === 'completed' && item.downloadUrl && (
                  <a
                    id={`download-link-${item.id}`}
                    href={item.downloadUrl}
                    download={`${item.name.replace(/\.[^/.]+$/, "")}.webp`}
                    className="p-2 text-blue-600 hover:bg-blue-50 hover:text-blue-750 rounded-lg transition-colors border border-blue-100"
                    title="Download WebP File"
                  >
                    <ArrowDownToLine className="w-4 h-4" />
                  </a>
                )}

                <button
                  id={`remove-item-${item.id}`}
                  type="button"
                  onClick={() => clearQueueItem(item.id)}
                  disabled={['uploading', 'converting'].includes(item.status)}
                  className={`p-2 rounded-lg border border-transparent transition-colors ${
                    ['uploading', 'converting'].includes(item.status)
                      ? 'text-slate-250 cursor-not-allowed'
                      : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600 hover:border-slate-200'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
