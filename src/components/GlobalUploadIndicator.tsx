'use client';

import { useUpload } from '@/contexts/UploadContext';

export function GlobalUploadIndicator() {
  const { uploads, cancelUpload, clearCompleted } = useUpload();

  // Show all uploads (including completed/failed for a few seconds)
  if (uploads.length === 0) {
    return null;
  }

  const hasActive = uploads.some(u => 
    u.state === 'queued' || u.state === 'uploading' || u.state === 'processing'
  );
  const hasCompleted = uploads.some(u => 
    u.state === 'completed' || u.state === 'failed' || u.state === 'uploaded'
  );

  return (
    <div className="fixed bottom-4 right-4 z-[100] w-96 max-w-[calc(100vw-2rem)]">
      <div className="bg-black border-2 border-green-500 p-4 shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-green-500">
            {hasActive ? `📤 UPLOADING (${uploads.length})` : `✅ COMPLETED (${uploads.length})`}
          </h3>
          {hasCompleted && (
            <button
              onClick={clearCompleted}
              className="text-xs text-green-500/70 hover:text-green-500 font-display"
            >
              [CLEAR]
            </button>
          )}
        </div>

        {/* Upload List */}
        <div className="space-y-3 max-h-80 overflow-y-auto">
          {uploads.map((upload) => (
            <div key={upload.id} className="border border-green-500/30 p-3">
              {/* File Info */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <div className="font-display text-sm text-green-500 truncate">
                    {upload.fileName}
                  </div>
                  <div className="text-xs text-green-500/70">
                    {upload.fileSizeMB} MB
                  </div>
                </div>
                {upload.state === 'uploading' && (
                  <button
                    onClick={() => cancelUpload(upload.id)}
                    className="ml-2 text-xs text-green-500/70 hover:text-red-500 font-display whitespace-nowrap"
                  >
                    [CANCEL]
                  </button>
                )}
              </div>

              {/* Progress Bar */}
              <div className="mb-2">
                <div className="w-full bg-green-500/20 h-2">
                  <div
                    className="bg-green-500 h-2 transition-all duration-300"
                    style={{ width: `${upload.progress}%` }}
                  />
                </div>
                <div className="text-xs text-green-500/70 mt-1 text-right font-mono">
                  {upload.progress}%
                </div>
              </div>

              {/* Status */}
              <div className="text-xs font-display">
                {upload.state === 'queued' && (
                  <span className="text-green-500/70">⏳ QUEUED</span>
                )}
                {upload.state === 'uploading' && (
                  <span className="text-green-500">📤 UPLOADING...</span>
                )}
                {upload.state === 'processing' && (
                  <span className="text-green-500 animate-pulse">🤖 PROCESSING...</span>
                )}
                {upload.state === 'uploaded' && (
                  <span className="text-green-500">✅ UPLOADED</span>
                )}
                {upload.state === 'completed' && (
                  <span className="text-green-500">✅ COMPLETED</span>
                )}
                {upload.state === 'failed' && (
                  <span className="text-red-500">❌ FAILED{upload.error ? `: ${upload.error}` : ''}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Message */}
        <div className="mt-3 text-xs text-green-500/70 font-display text-center">
          Feel free to explore!
        </div>
      </div>
    </div>
  );
}
