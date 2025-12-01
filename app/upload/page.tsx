'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import { ImageUploader } from '@/app/components/image-uploader';
import { CompletionModal } from '@/app/components/completion-modal';
import { UploadedImage } from '@/types/index';

export default function UploadPage() {
  const router = useRouter();
  const supabase = createClient();
  const [selectedImages, setSelectedImages] = useState<UploadedImage[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [error, setError] = useState<string>('');

  const handleSubmit = async () => {
    if (selectedImages.length === 0) {
      setError('최소 1장 이상의 이미지를 선택해주세요');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/auth/login');
        return;
      }

      // 업로드된 URL만 필터링
      const uploadedUrls = selectedImages
        .filter((img) => img.uploadedUrl)
        .map((img) => img.uploadedUrl!);

      if (uploadedUrls.length === 0) {
        setError('업로드되지 않은 이미지가 있습니다. 잠시 기다렸다가 다시 시도해주세요');
        setSubmitting(false);
        return;
      }

      // generations 테이블에 INSERT
      const response = await fetch('/api/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input_image_urls: uploadedUrls,
          user_email: user.email,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || '요청 처리에 실패했습니다');
      }

      setUserEmail(user.email || '');
      setShowModal(true);
      setSelectedImages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            추억을 영상으로 만들기
          </h1>
          <p className="text-gray-600 mb-8">
            소중한 사진들을 선택하면, 우리가 감성 가득한 영상으로 제작해 메일로 보내드립니다.
            <br />
            최대 12장까지 선택할 수 있으며, 각 사진은 5초 길이의 영상으로 제작됩니다.
          </p>

          <ImageUploader
            onImagesSelected={setSelectedImages}
            disabled={submitting}
          />

          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          <div className="mt-8 flex justify-center">
            <button
              onClick={handleSubmit}
              disabled={submitting || selectedImages.length === 0}
              className="px-8 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? '처리 중...' : '영상 제작 시작'}
            </button>
          </div>
        </div>
      </div>

      <CompletionModal
        isOpen={showModal}
        userEmail={userEmail}
        onClose={() => {
          setShowModal(false);
          // 모달 닫은 후에도 페이지에 머물기
        }}
      />
    </div>
  );
}
