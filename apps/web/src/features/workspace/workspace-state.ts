import type { Review } from '@codementor/contracts';

import { ApiClientError } from '../../lib/api-client.js';

export type WorkspaceBannerTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';

export interface WorkspaceStatusModel {
  readonly tone: WorkspaceBannerTone;
  readonly role: 'status' | 'alert';
  readonly title: string;
  readonly detail: string;
  readonly showRetry: boolean;
}

function describeError(error: ApiClientError | Error): { title: string; detail: string } {
  if (error instanceof ApiClientError) {
    if (error.status === 429) {
      const retryHint =
        error.retryAfterSeconds !== undefined
          ? ` Vui lòng thử lại sau ${error.retryAfterSeconds}s.`
          : '';
      return {
        title: `Vượt giới hạn yêu cầu (HTTP 429 · ${error.code})`,
        detail: `${error.message}${retryHint}`,
      };
    }
    if (error.status === 408 || error.status === 504) {
      return {
        title: `Hết thời gian chờ phân tích (HTTP ${error.status})`,
        detail: error.message,
      };
    }
    if (error.status === 503) {
      return {
        title: `Dịch vụ phân tích tạm không sẵn sàng (HTTP 503 · ${error.code})`,
        detail: error.message,
      };
    }
    if (error.status === 404) {
      return {
        title: `Endpoint hoặc phiên review chưa khả dụng (HTTP 404 · ${error.code})`,
        detail: error.message,
      };
    }
    return {
      title: `Review thất bại (HTTP ${error.status || 'NETWORK'} · ${error.code})`,
      detail: error.message,
    };
  }

  return {
    title: 'Review thất bại',
    detail: error.message || 'Đã xảy ra lỗi không xác định.',
  };
}

export function deriveWorkspaceStatus(params: {
  review: Review | null;
  isSubmitting: boolean;
  isPolling: boolean;
  isStale: boolean;
  error: ApiClientError | Error | null;
}): WorkspaceStatusModel {
  const { review, isSubmitting, isPolling, isStale, error } = params;

  if (isStale) {
    return {
      tone: 'warning',
      role: 'alert',
      title: 'Code đã thay đổi',
      detail:
        'Kết quả và marker trước đó không còn khớp với mã nguồn hiện tại và đã được tắt. Nhấn Review lại để phân tích bản mới.',
      showRetry: true,
    };
  }

  if (error) {
    const described = describeError(error);
    return {
      tone: 'error',
      role: 'alert',
      title: described.title,
      detail: described.detail,
      showRetry: true,
    };
  }

  if (isSubmitting) {
    return {
      tone: 'info',
      role: 'status',
      title: 'Đang gửi yêu cầu review...',
      detail: 'Đang chụp snapshot bất biến và gửi tới API /api/v1/reviews.',
      showRetry: false,
    };
  }

  if (!review) {
    if (isPolling) {
      return {
        tone: 'info',
        role: 'status',
        title: 'Đang xếp hàng phân tích',
        detail: 'Máy chủ đã nhận yêu cầu và đang chờ kết quả phân tích tĩnh.',
        showRetry: false,
      };
    }
    return {
      tone: 'neutral',
      role: 'status',
      title: 'Sẵn sàng phân tích',
      detail: 'Nhập mã nguồn JavaScript/TypeScript hoặc nạp Sample, sau đó nhấn Review code.',
      showRetry: false,
    };
  }

  switch (review.status) {
    case 'QUEUED':
      return {
        tone: 'info',
        role: 'status',
        title: 'Đang xếp hàng phân tích',
        detail: 'Phiên review đang chờ worker phân tích tĩnh xử lý.',
        showRetry: false,
      };
    case 'STATIC_RUNNING':
      return {
        tone: 'info',
        role: 'status',
        title: 'Đang chạy phân tích tĩnh',
        detail: 'Đang kiểm tra cú pháp và bộ quy tắc ESLint trên snapshot hiện tại.',
        showRetry: false,
      };
    case 'STATIC_READY':
      return {
        tone: 'info',
        role: 'status',
        title: 'Kết quả tĩnh đã sẵn sàng',
        detail: `Tìm thấy ${review.issues.length} vấn đề tĩnh (${review.rulesetVersion}).`,
        showRetry: false,
      };
    case 'AI_RUNNING':
      return {
        tone: 'info',
        role: 'status',
        title: 'Đang chạy phân tích AI',
        detail:
          'Kết quả tĩnh đã sẵn sàng để đọc trong khi Gemini đang bổ sung giải thích và nghi vấn logic.',
        showRetry: false,
      };
    case 'PARTIAL':
      return {
        tone: 'warning',
        role: 'alert',
        title: 'Kết quả một phần (chỉ có phân tích tĩnh)',
        detail:
          review.aiStatus === 'BLOCKED'
            ? 'Bước AI bị chặn (chưa đồng ý hoặc phát hiện chuỗi nhạy cảm). Kết quả tĩnh vẫn hiển thị đầy đủ.'
            : 'Bước AI tạm thời thất bại hoặc hết thời gian chờ. Kết quả tĩnh vẫn hiển thị đầy đủ.',
        showRetry: true,
      };
    case 'FAILED':
      return {
        tone: 'error',
        role: 'alert',
        title: 'Phân tích tĩnh thất bại',
        detail: 'Không thể hoàn tất phân tích cho snapshot này. Vui lòng thử lại.',
        showRetry: true,
      };
    case 'COMPLETED':
      if (review.issues.length === 0) {
        return {
          tone: 'success',
          role: 'status',
          title: 'Không phát hiện vấn đề theo phạm vi phân tích',
          detail: `Ruleset ${review.rulesetVersion} không báo lỗi trên snapshot này (không đồng nghĩa mã nguồn đúng tuyệt đối).`,
          showRetry: false,
        };
      }
      return {
        tone: 'success',
        role: 'status',
        title: `Phân tích hoàn tất (${review.issues.length} vấn đề)`,
        detail: `Ruleset: ${review.rulesetVersion}. Chọn từng vấn đề để xem vị trí và căn cứ.`,
        showRetry: false,
      };
  }
}
