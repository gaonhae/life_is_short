'use client';

interface CompletionModalProps {
  isOpen: boolean;
  userEmail: string;
  onClose: () => void;
}

export function CompletionModal({ isOpen, userEmail, onClose }: CompletionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          이미지 업로드 완료!
        </h2>
        <div className="space-y-4 text-gray-700 mb-6">
          <p>
            소중한 추억들이 영상으로 제작 중입니다.
          </p>
          <p>
            제작이 완료되면 <strong>{userEmail}</strong>로 이메일을 보내드리겠습니다.
          </p>
          <p className="text-sm text-gray-500">
            영상 제작에는 몇 분 정도 소요될 수 있습니다.
          </p>
        </div>
        <button
          onClick={onClose}
          className="w-full bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700"
        >
          확인
        </button>
      </div>
    </div>
  );
}
