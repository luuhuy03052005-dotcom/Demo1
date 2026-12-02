import type { Review } from '@codementor/contracts';

import { Button } from '../../components/ui/Button.js';
import type { ApiClientError } from '../../lib/api-client.js';
import { cn } from '../../lib/utils.js';
import { deriveWorkspaceStatus } from './workspace-state.js';

export interface StatusBarProps {
  review: Review | null;
  isSubmitting: boolean;
  isPolling: boolean;
  isStale: boolean;
  error: ApiClientError | Error | null;
  onRetryReview: () => void;
}

export function StatusBar({
  review,
  isSubmitting,
  isPolling,
  isStale,
  error,
  onRetryReview,
}: StatusBarProps) {
  const model = deriveWorkspaceStatus({
    review,
    isSubmitting,
    isPolling,
    isStale,
    error,
  });

  return (
    <div
      className={cn('status-bar', `status-bar--${model.tone}`)}
      role={model.role}
      aria-live={model.role === 'alert' ? 'assertive' : 'polite'}
    >
      <div className="status-bar__copy">
        <strong className="status-bar__title">{model.title}</strong>
        <span className="status-bar__detail">{model.detail}</span>
      </div>
      {model.showRetry && (
        <Button variant="secondary" size="sm" onClick={onRetryReview}>
          Review lại
        </Button>
      )}
    </div>
  );
}
