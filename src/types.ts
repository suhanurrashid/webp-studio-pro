export interface ConversionItem {
  id: string;
  name: string;
  originalSize: number;
  convertedSize?: number;
  status: 'pending' | 'uploading' | 'converting' | 'completed' | 'failed';
  progress: number;
  error?: string;
  downloadUrl?: string;
  fileType: string;
}

export interface ConversionHistoryItem {
  id: string;
  fileName: string;
  fileType: string;
  originalSize: number;
  convertedSize: number;
  savedPercentage: number;
  timestamp: string;
  quality: number;
  lossless: boolean;
  status: 'completed' | 'failed';
}

export interface ConversionSettings {
  quality: number;
  lossless: boolean;
  resizeWidth?: number;
  resizeHeight?: number;
  keepMetadata: boolean;
}

export interface ConversionStats {
  totalProcessed: number;
  totalOriginalSize: number;
  totalConvertedSize: number;
  totalSavedBytes: number;
  averageCompressionRatio: number;
  successRate: number;
}
