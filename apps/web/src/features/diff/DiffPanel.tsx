import type { Suggestion } from '@codementor/contracts';

import { Button } from '../../components/ui/Button.js';

export interface DiffValidationSummary {
  readonly resolvedCount: number;
  readonly remainingCount: number;
  readonly newIssues: readonly string[];
  readonly blockedReason?: string | null;
}

export interface DiffPanelProps {
  suggestion: Suggestion | null;
  validation?: DiffValidationSummary | null;
  isStale: boolean;
  onAccept?: () => void;
  onReject?: () => void;
}

export function DiffPanel({
  suggestion,
  validation = null,
  isStale,
  onAccept,
  onReject,
}: DiffPanelProps) {
  if (!suggestion) {
    return (
      <section className="diff-panel" aria-label="Xem trước thay đổi (Diff)">
        <h2>Diff &amp; Kiểm tra bản vá</h2>
        <p className="diff-panel__empty">
          Chưa có bản vá để xem diff. Sau khi Stage 5 nối endpoint đề xuất và kiểm tra patch thật,
          mọi thay đổi sẽ hiển thị Before/After và kết quả re-lint tại đây trước khi bạn xác nhận
          Accept hoặc Reject.
        </p>
      </section>
    );
  }

  const isBlocked =
    isStale ||
    suggestion.status === 'BLOCKED' ||
    Boolean(validation?.blockedReason) ||
    (validation?.newIssues.length ?? 0) > 0;

  const blockedMessage = isStale
    ? 'Code đã thay đổi so với snapshot tạo patch. Đã khóa Accept — hãy chạy Review lại.'
    : (validation?.blockedReason ??
      (validation && validation.newIssues.length > 0
        ? `Bản vá làm phát sinh lỗi mới: ${validation.newIssues.join(', ')}`
        : suggestion.status === 'BLOCKED'
          ? 'Bản vá chưa vượt qua kiểm tra tĩnh nên đã khóa Accept.'
          : null));

  return (
    <section className="diff-panel" aria-label="Xem trước thay đổi (Diff)">
      <div className="diff-panel__header">
        <h2>So sánh Before / After</h2>
        <span className="pill">{suggestion.status}</span>
      </div>

      {blockedMessage && (
        <div className="state-banner state-banner--error" role="alert">
          {blockedMessage}
        </div>
      )}

      {validation && (
        <div className="diff-validation">
          <span>Đã giải quyết: {validation.resolvedCount}</span>
          <span>Còn lại: {validation.remainingCount}</span>
          <span>Lỗi mới: {validation.newIssues.length}</span>
        </div>
      )}

      <div className="diff-blocks">
        <div className="diff-block diff-block--before">
          <h3>Trước khi sửa</h3>
          <pre>
            <code>{suggestion.originalText}</code>
          </pre>
        </div>
        <div className="diff-block diff-block--after">
          <h3>Sau khi sửa</h3>
          <pre>
            <code>{suggestion.replacementText}</code>
          </pre>
        </div>
      </div>

      <div className="diff-panel__actions">
        <Button variant="primary" disabled={isBlocked || !onAccept} onClick={onAccept}>
          Accept patch
        </Button>
        <Button variant="secondary" disabled={!onReject} onClick={onReject}>
          Reject
        </Button>
      </div>
    </section>
  );
}
