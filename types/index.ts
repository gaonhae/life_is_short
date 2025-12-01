export type GenerationStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Generation {
  id: string;
  user_id: string;
  status: GenerationStatus;
  input_image_urls: string[];
  prompt: string;
  output_video_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UploadedImage {
  file: File;
  preview: string;
  uploadedUrl?: string;
}
