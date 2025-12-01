'use client';

import { useState, useRef } from 'react';
import { createClient } from '@/lib/supabase';
import { UploadedImage } from '@/types/index';

const MAX_IMAGES = 12;

interface ImageUploaderProps {
  onImagesSelected: (images: UploadedImage[]) => void;
  disabled?: boolean;
}

export function ImageUploader({ onImagesSelected, disabled }: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImages, setSelectedImages] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>('');
  const supabase = createClient();

  const handleFileSelect = async (files: FileList | null) => {
    if (!files) return;

    setError('');
    const newImages: UploadedImage[] = [];
    const filesToUpload = Array.from(files).slice(
      0,
      MAX_IMAGES - selectedImages.length
    );

    if (selectedImages.length + filesToUpload.length > MAX_IMAGES) {
      setError(`최대 ${MAX_IMAGES}장까지만 업로드할 수 있습니다`);
      return;
    }

    for (const file of filesToUpload) {
      if (!file.type.startsWith('image/')) {
        setError('이미지 파일만 업로드할 수 있습니다');
        continue;
      }

      const preview = URL.createObjectURL(file);
      newImages.push({
        file,
        preview,
      });
    }

    const updated = [...selectedImages, ...newImages];
    setSelectedImages(updated);

    // 서버에 업로드 (선택적: 나중에 batch 처리)
    await uploadImagesToSupabase(newImages, updated);
  };

  const uploadImagesToSupabase = async (
    newImages: UploadedImage[],
    allImages: UploadedImage[]
  ) => {
    setUploading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('인증 정보가 없습니다');

      const updatedImages: UploadedImage[] = [];

      for (let i = 0; i < newImages.length; i++) {
        const image = newImages[i];
        const fileName = `${user.id}/${Date.now()}-${i}-${image.file.name}`;

        const { data, error } = await supabase.storage
          .from('memories')
          .upload(fileName, image.file, {
            cacheControl: '3600',
            upsert: false,
          });

        if (error) throw error;

        const {
          data: { publicUrl },
        } = supabase.storage.from('memories').getPublicUrl(data.path);

        updatedImages.push({
          ...image,
          uploadedUrl: publicUrl,
        });
      }

      const finalImages = allImages.map((img) => {
        const uploaded = updatedImages.find((u) => u.file === img.file);
        return uploaded || img;
      });

      setSelectedImages(finalImages);
      onImagesSelected(finalImages);
    } catch (err) {
      setError(err instanceof Error ? err.message : '업로드에 실패했습니다');
      // 실패한 이미지 제거
      setSelectedImages((prev) =>
        prev.filter((img) => !newImages.includes(img))
      );
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    const removed = selectedImages[index];
    URL.revokeObjectURL(removed.preview);
    const updated = selectedImages.filter((_, i) => i !== index);
    setSelectedImages(updated);
    onImagesSelected(updated);
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onClick={openFileDialog}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          disabled || uploading
            ? 'border-gray-300 bg-gray-50 cursor-not-allowed'
            : 'border-indigo-300 hover:border-indigo-500 hover:bg-indigo-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => handleFileSelect(e.target.files)}
          disabled={disabled || uploading}
          className="hidden"
        />
        <div className="text-center">
          <p className="text-lg font-medium text-gray-700">
            이미지를 선택하거나 여기에 드래그하세요
          </p>
          <p className="text-sm text-gray-500 mt-2">
            최대 {MAX_IMAGES}장, 각 이미지는 5초 영상으로 제작됩니다
          </p>
          {selectedImages.length > 0 && (
            <p className="text-sm text-indigo-600 mt-2">
              {selectedImages.length}/{MAX_IMAGES}
            </p>
          )}
        </div>
      </div>

      {error && <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {selectedImages.length > 0 && (
        <div className="mt-6">
          <h3 className="font-medium text-gray-700 mb-4">선택된 이미지</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {selectedImages.map((image, index) => (
              <div key={index} className="relative group">
                <img
                  src={image.preview}
                  alt={`Selected ${index + 1}`}
                  className="w-full h-32 object-cover rounded-lg"
                />
                {!image.uploadedUrl && (
                  <div className="absolute inset-0 bg-black bg-opacity-40 rounded-lg flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border border-white border-t-transparent"></div>
                  </div>
                )}
                <button
                  onClick={() => removeImage(index)}
                  disabled={uploading}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
