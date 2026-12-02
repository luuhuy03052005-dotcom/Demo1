import type { Review } from '@codementor/contracts';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '../../lib/api-client.js';
import { StatusBar } from './StatusBar.js';

function makeReview(overrides: Partial<Review> = {}): Review {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    versionId: '22222222-2222-4222-8222-222222222222',
    contentHash: 'a'.repeat(64),
    status: 'COMPLETED',
    aiStatus: 'NOT_REQUESTED',
    rulesetVersion: 'eslint-js-1.0.0',
    issues: [],
    createdAt: '2026-12-02T05:00:00.000Z',
    expiresAt: '2026-12-02T05:30:00.000Z',
    ...overrides,
  };
}

describe('StatusBar', () => {
  it('renders idle guidance when no review has run', () => {
    render(
      <StatusBar
        review={null}
        isSubmitting={false}
        isPolling={false}
        isStale={false}
        error={null}
        onRetryReview={vi.fn()}
      />,
    );

    expect(screen.getByText(/Sẵn sàng phân tích/i)).toBeInTheDocument();
  });

  it('renders phase states without fake percentages', () => {
    const phases: Array<{ status: Review['status']; expected: RegExp }> = [
      { status: 'QUEUED', expected: /Đang xếp hàng/i },
      { status: 'STATIC_RUNNING', expected: /Đang chạy phân tích tĩnh/i },
      { status: 'STATIC_READY', expected: /Kết quả tĩnh đã sẵn sàng/i },
      { status: 'AI_RUNNING', expected: /Đang chạy phân tích AI/i },
    ];

    for (const phase of phases) {
      const { unmount } = render(
        <StatusBar
          review={makeReview({ status: phase.status })}
          isSubmitting={false}
          isPolling={true}
          isStale={false}
          error={null}
          onRetryReview={vi.fn()}
        />,
      );
      expect(screen.getByText(phase.expected)).toBeInTheDocument();
      expect(screen.queryByText(/%/)).not.toBeInTheDocument();
      unmount();
    }
  });

  it('renders truthful clean copy without claiming absolute correctness', () => {
    render(
      <StatusBar
        review={makeReview({ status: 'COMPLETED', issues: [] })}
        isSubmitting={false}
        isPolling={false}
        isStale={false}
        error={null}
        onRetryReview={vi.fn()}
      />,
    );

    expect(screen.getByText(/Không phát hiện vấn đề theo phạm vi phân tích/i)).toBeInTheDocument();
  });

  it('renders partial, failed (429), and stale banners with retry action', () => {
    const onRetry = vi.fn();

    const { rerender } = render(
      <StatusBar
        review={makeReview({ status: 'PARTIAL', aiStatus: 'FAILED' })}
        isSubmitting={false}
        isPolling={false}
        isStale={false}
        error={null}
        onRetryReview={onRetry}
      />,
    );
    expect(screen.getByText(/Kết quả một phần/i)).toBeInTheDocument();

    rerender(
      <StatusBar
        review={null}
        isSubmitting={false}
        isPolling={false}
        isStale={false}
        error={
          new ApiClientError({
            status: 429,
            code: 'RATE_LIMITED',
            message: 'Vượt giới hạn tốc độ.',
            retryAfterSeconds: 30,
          })
        }
        onRetryReview={onRetry}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/429/i);
    expect(screen.getByRole('alert')).toHaveTextContent(/30s/i);

    rerender(
      <StatusBar
        review={makeReview({ status: 'COMPLETED' })}
        isSubmitting={false}
        isPolling={false}
        isStale={true}
        error={null}
        onRetryReview={onRetry}
      />,
    );
    expect(screen.getByText(/Code đã thay đổi/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Review lại/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
