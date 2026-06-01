import React, { useState, useEffect, useRef } from 'react';
import { 
  UploadCloud, 
  FileImage, 
  Settings, 
  Database,
  ArrowRight,
  TrendingDown,
  Clock,
  ExternalLink,
  Sliders,
  Sparkles,
  Info,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FolderOpen,
  HelpCircle,
  Code
} from 'lucide-react';
import { ConversionItem, ConversionHistoryItem, ConversionSettings, ConversionStats } from './types';
import { ConversionSettingsForm } from './components/ConversionSettingsForm';
import { ConversionQueue, formatBytes } from './components/ConversionQueue';
import { HistoryDashboard } from './components/HistoryDashboard';

export default function App() {
  const [activeTab, setActiveTab] = useState<'convert' | 'history'>('convert');
  const [settings, setSettings] = useState<ConversionSettings>({
    quality: 80,
    lossless: false,
    keepMetadata: false,
  });

  const [queue, setQueue] = useState<ConversionItem[]>([]);
  const [history, setHistory] = useState<ConversionHistoryItem[]>([]);
  const [stats, setStats] = useState<ConversionStats>({
    totalProcessed: 0,
    totalOriginalSize: 0,
    totalConvertedSize: 0,
    totalSavedBytes: 0,
    averageCompressionRatio: 0,
    successRate: 0,
  });

  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch History and Stats on load
  const loadDatabaseData = async () => {
    setLoadingHistory(true);
    try {
      const [historyRes, statsRes] = await Promise.all([
        fetch('/api/history'),
        fetch('/api/stats')
      ]);
      if (historyRes.ok && statsRes.ok) {
        const historyData = await historyRes.json();
        const statsData = await statsRes.json();
        setHistory(historyData);
        setStats(statsData);
      }
    } catch (error) {
      console.error('Error fetching dashboard database records:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadDatabaseData();
  }, []);

  // Sync state if history changes inside tab active hooks
  useEffect(() => {
    if (activeTab === 'history') {
      loadDatabaseData();
    }
  }, [activeTab]);

  // Handle Drag & Drop styles
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesSelected(e.target.files);
    }
  };

  // Process files selected by user
  const handleFilesSelected = (fileList: FileList) => {
    const newItems: ConversionItem[] = [];
    
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      // Only permit images
      if (!file.type.startsWith('image/')) {
        alert(`File "${file.name}" is not an image and will be skipped.`);
        continue;
      }

      newItems.push({
        id: Math.random().toString(36).substring(2, 11),
        name: file.name,
        originalSize: file.size,
        status: 'pending',
        progress: 0,
        fileType: file.type.split('/')[1] || 'png',
      });
    }

    if (newItems.length === 0) return;

    setQueue((prev) => [...prev, ...newItems]);

    // Start converting files sequentially / with max concurrency
    // Trigger sequential pipeline
    newItems.forEach((item, index) => {
      // Find the actual file in fileList to upload
      const matchedFile = Array.from(fileList).find(f => f.name === item.name);
      if (matchedFile) {
        uploadAndConvertFile(item.id, matchedFile);
      }
    });
  };

  // Convert image to WebP through Express Server
  const uploadAndConvertFile = (id: string, file: File) => {
    setQueue((prev) => prev.map((item) => item.id === id ? { ...item, status: 'uploading', progress: 5 } : item));

    const formData = new FormData();
    formData.append('image', file);
    formData.append('quality', settings.quality.toString());
    formData.append('lossless', settings.lossless.toString());
    formData.append('keepMetadata', settings.keepMetadata.toString());
    
    if (settings.resizeWidth) {
      formData.append('resizeWidth', settings.resizeWidth.toString());
    }
    if (settings.resizeHeight) {
      formData.append('resizeHeight', settings.resizeHeight.toString());
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/convert', true);

    // Track upload progress
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const percent = Math.round((e.loaded / e.total) * 90); // Cap upload visual to 90%
        setQueue((prev) => prev.map((item) => item.id === id ? { ...item, progress: percent } : item));
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200) {
        const responseBlob = new Blob([xhr.response], { type: 'image/webp' });
        const convertedSize = parseInt(xhr.getResponseHeader('X-Converted-Size') || '0', 10);
        const downloadUrl = URL.createObjectURL(responseBlob);

        setQueue((prev) => prev.map((item) => item.id === id ? { 
          ...item, 
          status: 'completed', 
          progress: 100,
          convertedSize,
          downloadUrl
        } : item));

        // Increment stats locally or refresh
        loadDatabaseData();
      } else {
        // Parse error response
        let errorMsg = 'Failed to compile.';
        try {
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const resJson = JSON.parse(reader.result as string);
              errorMsg = resJson.error || errorMsg;
              setErrorState(id, errorMsg);
            } catch {
              setErrorState(id, errorMsg);
            }
          };
          reader.readAsText(xhr.response);
        } catch {
          setErrorState(id, errorMsg);
        }
      }
    };

    xhr.onerror = () => {
      setErrorState(id, 'Network connection or server error.');
    };

    // Receive arraybuffer binary blob
    xhr.responseType = 'blob';
    xhr.send(formData);
  };

  const setErrorState = (id: string, error: string) => {
    setQueue((prev) => prev.map((item) => item.id === id ? { ...item, status: 'failed', error, progress: 100 } : item));
    loadDatabaseData();
  };

  // Actions
  const clearQueueItem = (id: string) => {
    setQueue((prev) => {
      const item = prev.find(q => q.id === id);
      if (item?.downloadUrl) {
        URL.revokeObjectURL(item.downloadUrl);
      }
      return prev.filter(q => q.id !== id);
    });
  };

  const clearAllQueue = () => {
    queue.forEach(item => {
      if (item.downloadUrl) {
        URL.revokeObjectURL(item.downloadUrl);
      }
    });
    setQueue([]);
  };

  const clearAllHistoryLogs = async () => {
    if (confirm('Are you sure you want to format and wipe all system logs? This cannot be undone.')) {
      try {
        const res = await fetch('/api/history', { method: 'DELETE' });
        if (res.ok) {
          loadDatabaseData();
        }
      } catch (error) {
        console.error('Error wiping server history logs:', error);
      }
    }
  };

  const deleteSpecificHistoryRecord = async (id: string) => {
    try {
      const res = await fetch(`/api/history?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadDatabaseData();
      }
    } catch (error) {
      console.error('Error purging local record:', error);
    }
  };

  // Download all completed items concurrently
  const downloadAllCompleted = () => {
    const completedItems = queue.filter(item => item.status === 'completed' && item.downloadUrl);
    if (completedItems.length === 0) return;

    completedItems.forEach((item, idx) => {
      // Small timeout between downloads to let browsers handle batch cycles smoothly
      setTimeout(() => {
        const link = document.createElement('a');
        link.href = item.downloadUrl!;
        link.download = `${item.name.replace(/\.[^/.]+$/, "")}.webp`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, idx * 250);
    });
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-slate-800 antialiased font-sans flex flex-col justify-between">
      {/* Visual background pattern blobs */}
      <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-blue-50/30 to-transparent pointer-events-none -z-10" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        {/* Elegant Top Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 pb-6 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="bg-blue-600 text-white p-2 text-xs font-bold rounded flex items-center justify-center font-sans">
                W
              </div>
              <h1 id="app-title" className="text-xl font-bold tracking-tight text-slate-900">
                WebPify Pro
              </h1>
              <span className="text-[10px] font-mono tracking-wide font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded uppercase">
                Sharp Engine v2.0
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              একটি প্রফেশনাল ইমেজ কনভার্টার টুল: high-speed multi-format batch WebP compiling with minimal latency.
            </p>
          </div>

          {/* Interactive Navigation Tabs */}
          <div className="flex items-center bg-gray-200/50 p-1 rounded-lg">
            <button
              id="tab-btn-convert"
              onClick={() => setActiveTab('convert')}
              className={`flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded transition-all border-0 cursor-pointer ${
                activeTab === 'convert' 
                  ? 'bg-white text-blue-650 shadow-sm' 
                  : 'text-gray-500 hover:text-slate-800'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Converter Workroom</span>
            </button>
            <button
              id="tab-btn-history"
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded transition-all border-0 cursor-pointer ${
                activeTab === 'history' 
                  ? 'bg-white text-blue-650 shadow-sm' 
                  : 'text-gray-500 hover:text-slate-800'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Export Logs</span>
            </button>
          </div>
        </header>

        {/* Tab 1: Converter Body */}
        {activeTab === 'convert' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Setting parameters inputs & file dropping */}
            <div className="lg:col-span-2 space-y-6">
              {/* Drag drop zone card */}
              <div 
                id="dropzone-interactive"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                className={`border border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  isDragging 
                    ? 'border-blue-500 bg-blue-50/40 shadow-inner' 
                    : 'border-slate-300 bg-white hover:border-blue-500 hover:shadow-sm'
                }`}
              >
                <input
                  id="image-file-picker"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileInputChange}
                  ref={fileInputRef}
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center space-y-4">
                  <div className={`p-4 rounded-xl ${isDragging ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-slate-400'} transition-colors`}>
                    <UploadCloud className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-700 text-sm">
                      Drag files here, or <span className="text-blue-600 underline">browse system directories</span>
                    </h3>
                    <p className="text-xs text-slate-450 mt-1 max-w-sm mx-auto">
                      Supports JPG, PNG, GIF, BMP, TIFF, WebP, AVIF, HEIC files. Max size 20MB per image.
                    </p>
                  </div>
                </div>
              </div>

              {/* Conversion queue active progress */}
              <ConversionQueue 
                queue={queue} 
                clearQueueItem={clearQueueItem}
                clearAllQueue={clearAllQueue}
              />

              {/* Bulk actions panel when items completed */}
              {queue.filter(item => item.status === 'completed').length > 0 && (
                <div id="bulk-actions-strip" className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-sm">
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>Ready for Batch Download</span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      All compiled files can be instantly saved to your local downloads directory.
                    </p>
                  </div>
                  <button
                    id="download-all-batch-btn"
                    onClick={downloadAllCompleted}
                    className="w-full sm:w-auto bg-blue-600 border-0 text-white font-semibold hover:bg-blue-750 text-xs px-5 py-2.5 rounded-xl shadow-sm transition-colors cursor-pointer"
                  >
                    Download Compiled Batch ({queue.filter(item => item.status === 'completed').length} Files)
                  </button>
                </div>
              )}
            </div>

            {/* Sidebar with settings controls */}
            <div className="space-y-6">
              <ConversionSettingsForm 
                settings={settings}
                setSettings={setSettings}
              />

              <div className="bg-white border border-gray-250 rounded-xl p-5 text-xs text-slate-500 space-y-3 shadow-xs">
                <div className="flex gap-2 items-start">
                  <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-slate-700 mb-0.5">Minimal Server Latency</h4>
                    <p className="leading-relaxed text-slate-500">This converter streams image chunks straight to on-memory buffer pipelines via `sharp`, releasing thread locks immediately upon compilation complete.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Dashboard Statistics & Logs */}
        {activeTab === 'history' && (
          <HistoryDashboard 
            history={history}
            stats={stats}
            loading={loadingHistory}
            onRefresh={loadDatabaseData}
            onClearAll={clearAllHistoryLogs}
            onDeleteRecord={deleteSpecificHistoryRecord}
          />
        )}
      </main>

      <footer className="border-t border-gray-200 bg-white py-6 mt-12 text-xs text-slate-400">
        <div className="max-w-7xl w-full mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <span className="font-semibold text-slate-600">WebPify Pro</span> • Beautifully scaled image converter microservice.
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px]">
            <span>PLATFORM CONTAINER: PORT 3000</span>
            <span>•</span>
            <span>NODE ENVIRONMENT</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
