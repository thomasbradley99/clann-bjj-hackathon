import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;
let isLoading = false;

/**
 * Load FFmpeg WebAssembly (only happens once per session)
 */
async function loadFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;

  if (isLoading) {
    // Wait for existing load to complete
    while (isLoading) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return ffmpegInstance!;
  }

  isLoading = true;
  ffmpegInstance = new FFmpeg();

  ffmpegInstance.on('log', ({ message }) => {
    console.log('[FFmpeg]', message);
  });

  // Load FFmpeg core from CDN
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
  await ffmpegInstance.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  });

  isLoading = false;
  return ffmpegInstance;
}

interface CompressionOptions {
  onLoadProgress?: (message: string, percent: number) => void;
  onCompressionProgress?: (percent: number) => void;
}

/**
 * Compress video to 720p for faster upload
 * Works on iPhone, Android, desktop - all modern browsers!
 */
export async function compressVideo(
  file: File,
  options: CompressionOptions = {}
): Promise<File> {
  const { onLoadProgress, onCompressionProgress } = options;

  try {
    // Step 1: Load FFmpeg
    onLoadProgress?.('Loading compression engine...', 0);
    const ffmpeg = await loadFFmpeg();
    onLoadProgress?.('Compression engine ready!', 100);

    // Step 2: Write input file
    onCompressionProgress?.(0);
    const inputName = 'input.mp4';
    const outputName = 'output.mp4';
    await ffmpeg.writeFile(inputName, await fetchFile(file));

    // Step 3: Monitor progress
    ffmpeg.on('progress', ({ progress }) => {
      const percent = Math.round(progress * 100);
      onCompressionProgress?.(percent);
    });

    // Step 4: Compress!
    // - Scale to 720p height
    // - Use H.264 codec (best compatibility)
    // - CRF 24 = good quality/size balance
    // - Fast preset = quicker compression
    // - 128k audio = good enough quality
    // - faststart = optimized for web streaming
    await ffmpeg.exec([
      '-i', inputName,
      '-vf', 'scale=-2:720',      // 720p, maintain aspect ratio
      '-c:v', 'libx264',           // H.264 video codec
      '-crf', '24',                // Quality (lower = better, 18-28 is good)
      '-preset', 'fast',           // Speed/quality tradeoff
      '-c:a', 'aac',               // AAC audio codec
      '-b:a', '128k',              // Audio bitrate
      '-movflags', '+faststart',   // Web optimization
      outputName
    ]);

    onCompressionProgress?.(100);

    // Step 5: Read compressed file
    const data = await ffmpeg.readFile(outputName);
    const compressedBlob = new Blob([data as BlobPart], { type: 'video/mp4' });

    // Clean up
    await ffmpeg.deleteFile(inputName);
    await ffmpeg.deleteFile(outputName);

    // Create new File object
    const originalName = file.name.replace(/\.[^/.]+$/, '');
    const compressedFile = new File(
      [compressedBlob],
      `${originalName}_compressed.mp4`,
      { type: 'video/mp4' }
    );

    const originalSizeMB = Math.round(file.size / (1024 * 1024));
    const compressedSizeMB = Math.round(compressedFile.size / (1024 * 1024));
    const savings = Math.round((1 - compressedFile.size / file.size) * 100);

    console.log(`[Compression Complete] ${originalSizeMB}MB → ${compressedSizeMB}MB (${savings}% smaller)`);

    return compressedFile;

  } catch (error) {
    console.error('[Compression Error]', error);
    throw error;
  }
}

/**
 * Check if video should be compressed
 */
export function shouldCompress(file: File): boolean {
  const sizeMB = file.size / (1024 * 1024);
  // Compress anything over 50MB
  return sizeMB > 50;
}

/**
 * Get estimated compression time based on file size
 */
export function getEstimatedTime(fileSizeMB: number): string {
  if (fileSizeMB < 50) return '~15 seconds';
  if (fileSizeMB < 100) return '~30 seconds';
  if (fileSizeMB < 200) return '~1 minute';
  return '~2 minutes';
}