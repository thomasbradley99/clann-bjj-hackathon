'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode, useRef } from 'react';
import { videos } from '@/lib/api-client';

interface Upload {
  id: string;
  fileName: string;
  fileSizeMB: number;
  progress: number;
  state: 'queued' | 'uploading' | 'identifying' | 'uploaded' | 'awaiting_selection' | 'processing' | 'completed' | 'failed';
  error?: string;
  videoId?: string;
  athletes?: Array<{ id: number; description: string }>;
  fighters?: Array<{ id: string; name: string; description: string }>;
}

interface UploadContextType {
  uploads: Upload[];
  startUpload: (files: File[], onSuccess?: () => void) => Promise<void>;
  cancelUpload: (id: string) => void;
  clearCompleted: () => void;
}

const UploadContext = createContext<UploadContextType | undefined>(undefined);

export function UploadProvider({ children }: { children: ReactNode }) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  
  // Store XHR references for each upload so we can cancel if needed
  const xhrRefs = useRef<Map<string, XMLHttpRequest>>(new Map());
  const onSuccessRef = useRef<(() => void) | undefined>(undefined);
  const removalTimeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const uploadToS3WithProgress = async (
    uploadId: string,
    presignedUrl: string,
    file: File,
    onProgress: (percent: number) => void
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhrRefs.current.set(uploadId, xhr);

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          resolve();
        } else {
          console.error('❌ S3 upload failed with status:', xhr.status);
          reject(new Error(`S3 upload failed with status ${xhr.status}: ${xhr.responseText}`));
        }
      });

      xhr.addEventListener('error', (e) => {
        console.error('❌ S3 upload network error');
        reject(new Error(`S3 upload failed - Network error. Status: ${xhr.status}`));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('Upload cancelled'));
      });
      
      // Direct S3 upload - no auth header needed, presigned URL has auth built in
      xhr.open('PUT', presignedUrl);
      xhr.setRequestHeader('Content-Type', file.type);
      xhr.send(file);
    });
  };

  const processUpload = async (uploadId: string, file: File) => {
    try {
      const fileSizeMB = Number((file.size / (1024 * 1024)).toFixed(2));

      // Update to uploading state
      setUploads(prev => prev.map(u => 
        u.id === uploadId ? { ...u, state: 'uploading' as const, fileSizeMB } : u
      ));

      // Step 1: Get presigned S3 upload URL from backend
      const uploadData = await videos.upload({
        filename: file.name,
        contentType: file.type
      });

      if (!uploadData.uploadUrl) {
        throw new Error('No upload URL received from backend');
      }

      // Step 2: Upload directly to S3 - 0-90%
      await uploadToS3WithProgress(
        uploadId,
        uploadData.uploadUrl,
        file,
        (progress) => {
          // Scale progress to 0-90% range
          const scaledProgress = Math.round(progress * 0.9);
          setUploads(prev => prev.map(u => 
            u.id === uploadId ? { ...u, progress: scaledProgress } : u
          ));
        }
      );

      // Step 2.5: Notify backend that upload is complete - 90-95%
      setUploads(prev => prev.map(u => 
        u.id === uploadId ? { ...u, progress: 95 } : u
      ));

      // Tell backend the S3 upload succeeded
      await videos.uploadComplete(uploadData.videoId);

      // Step 3: Fighter identification now happens in background on backend

      // Update to uploaded state (video ready for viewing)
      setUploads(prev => prev.map(u => 
        u.id === uploadId ? { 
          ...u, 
          state: 'uploaded' as const, 
          progress: 100,
          videoId: uploadData.videoId 
        } : u
      ));

      // Step 4: Trigger full analysis in background
      try {
        await videos.process(uploadData.videoId);
      } catch (analysisError) {
        console.error('❌ Full analysis failed to start:', analysisError);
      }

      // Step 5: Wait a moment for Lambda to start and update status to 'processing'
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Step 6: Verify video exists in dashboard before marking complete
      if (onSuccessRef.current) {
        await onSuccessRef.current(); // This calls loadData() to verify video exists
      }

      // Step 7: Auto-remove completed upload after 3 seconds
      const removalTimeout = setTimeout(() => {
        setUploads(prev => prev.filter(u => u.id !== uploadId));
        removalTimeoutsRef.current.delete(uploadId);
      }, 3000); // Remove after 3 seconds
      removalTimeoutsRef.current.set(uploadId, removalTimeout);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      console.error(`❌ Upload failed:`, errorMessage);
      
      setUploads(prev => prev.map(u => 
        u.id === uploadId ? { 
          ...u, 
          state: 'failed' as const,
          error: errorMessage
        } : u
      ));
      
      // Auto-remove failed upload after 5 seconds (longer than success)
      const removalTimeout = setTimeout(() => {
        setUploads(prev => prev.filter(u => u.id !== uploadId));
        removalTimeoutsRef.current.delete(uploadId);
      }, 5000); // Remove after 5 seconds
      removalTimeoutsRef.current.set(uploadId, removalTimeout);
    } finally {
      xhrRefs.current.delete(uploadId);
    }
  };

  const startUpload = useCallback(async (files: File[], onSuccess?: () => void) => {
    onSuccessRef.current = onSuccess;

    // Create upload entries for all files
    const newUploads: Upload[] = files.map(file => ({
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      fileName: file.name,
      fileSizeMB: Number((file.size / (1024 * 1024)).toFixed(2)),
      progress: 0,
      state: 'queued' as const
    }));

    setUploads(prev => [...prev, ...newUploads]);

    // Process uploads sequentially (one at a time)
    for (let i = 0; i < files.length; i++) {
      await processUpload(newUploads[i].id, files[i]);
    }
  }, []);

  const cancelUpload = useCallback((id: string) => {
    const xhr = xhrRefs.current.get(id);
    if (xhr) {
      xhr.abort();
      xhrRefs.current.delete(id);
    }
    
    // Clear any pending removal timeout
    const timeout = removalTimeoutsRef.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      removalTimeoutsRef.current.delete(id);
    }
    
    setUploads(prev => prev.map(u => 
      u.id === id ? { ...u, state: 'failed' as const, error: 'Cancelled' } : u
    ));
  }, []);

  const clearCompleted = useCallback(() => {
    // Clear all removal timeouts for items being removed
    setUploads(prev => {
      const toRemove = prev.filter(u => 
        u.state === 'completed' || u.state === 'failed' || u.state === 'uploaded'
      );
      toRemove.forEach(u => {
        const timeout = removalTimeoutsRef.current.get(u.id);
        if (timeout) {
          clearTimeout(timeout);
          removalTimeoutsRef.current.delete(u.id);
        }
      });
      return prev.filter(u => 
        u.state !== 'completed' && u.state !== 'failed' && u.state !== 'uploaded'
      );
    });
  }, []);

  return (
    <UploadContext.Provider value={{ uploads, startUpload, cancelUpload, clearCompleted }}>
      {children}
    </UploadContext.Provider>
  );
}

export function useUpload() {
  const context = useContext(UploadContext);
  if (!context) {
    throw new Error('useUpload must be used within UploadProvider');
  }
  return context;
}
