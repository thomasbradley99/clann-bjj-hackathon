/**
 * Utility to extract video metadata, particularly creation date/time
 * to verify videos were recorded recently on a phone
 */

export interface VideoMetadata {
  creationDate?: Date;
  lastModified?: Date;
  fileSize: number;
  duration?: number;
  width?: number;
  height?: number;
  mimeType: string;
  // Additional metadata that might be available
  metadata?: {
    [key: string]: any;
  };
}

/**
 * Extract metadata from a video file
 * This works in the browser before upload
 */
export async function extractVideoMetadata(file: File): Promise<VideoMetadata> {
  const metadata: VideoMetadata = {
    fileSize: file.size,
    mimeType: file.type,
    lastModified: new Date(file.lastModified),
  };

  // Try to get creation date from file metadata
  // Note: File.lastModified is when file was last saved, not necessarily when video was recorded
  // For actual video recording time, we need to read the video file itself

  // Create a video element to read video metadata
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);

    video.preload = 'metadata';
    
    video.onloadedmetadata = () => {
      try {
        metadata.duration = video.duration;
        metadata.width = video.videoWidth;
        metadata.height = video.videoHeight;

        // Try to get more metadata from the video element
        // Note: Browser APIs are limited, we can't easily access EXIF/metadata
        // For full metadata extraction, we'd need to use ffmpeg or a backend service
      } catch (e) {
        console.warn('Error reading video metadata:', e);
      }

      URL.revokeObjectURL(url);
      resolve(metadata);
    };

    video.onerror = () => {
      console.warn('Failed to load video metadata');
      URL.revokeObjectURL(url);
      resolve(metadata);
    };

    video.src = url;
  });
}

/**
 * Check if video was recorded recently (within last N days)
 */
export function isVideoRecent(metadata: VideoMetadata, maxDaysOld: number = 7): boolean {
  if (!metadata.creationDate && !metadata.lastModified) {
    // Can't determine age without dates
    return false;
  }

  const checkDate = metadata.creationDate || metadata.lastModified;
  if (!checkDate) return false;

  const now = new Date();
  const daysDiff = (now.getTime() - checkDate.getTime()) / (1000 * 60 * 60 * 24);
  
  return daysDiff <= maxDaysOld;
}

/**
 * Get human-readable age of video
 */
export function getVideoAge(metadata: VideoMetadata): string {
  if (!metadata.creationDate && !metadata.lastModified) {
    return 'Unknown';
  }

  const checkDate = metadata.creationDate || metadata.lastModified;
  if (!checkDate) return 'Unknown';

  const now = new Date();
  const daysDiff = (now.getTime() - checkDate.getTime()) / (1000 * 60 * 60 * 24);
  
  if (daysDiff < 1) {
    const hoursDiff = daysDiff * 24;
    if (hoursDiff < 1) {
      const minutesDiff = hoursDiff * 60;
      return `${Math.round(minutesDiff)} minutes ago`;
    }
    return `${Math.round(hoursDiff)} hours ago`;
  } else if (daysDiff < 30) {
    return `${Math.round(daysDiff)} days ago`;
  } else {
    const monthsDiff = daysDiff / 30;
    return `${Math.round(monthsDiff)} months ago`;
  }
}

