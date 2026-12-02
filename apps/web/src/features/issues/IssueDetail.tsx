import type { Issue } from '@codementor/contracts';

import { Button } from '../../components/ui/Button.js';
import {
  CATEGORY_LABELS,
  SEVERITY_META,
  SOURCE_LABELS,
  VERIFICATION_LABELS,
} from './issue-filters.js';

export interface IssueDetailProps {
  issue: Issue | null;
  isStale: boolean;
}

export function IssueDetail({ issue, isStale }: IssueDetailProps) {
  if (!issue) {
    return (
      <section className="issue-detail" aria-label="Chi tiết vấn đề">
        <p className="issue-detail__empty">
          Chọn một vấn đề trong danh sách để xem vị trí, căn cứ và giải thích chi tiết.
        </p>
      </section>
    );
  }

  const severityMeta = SEVERITY_META[issue.severity];

  return (
    <section className="issue-detail" aria-label="Chi tiết vấn đề">
      <div className="issue-detail__header">
        <div className="issue-item__meta">
          <span className={`severity-pill severity-pill--${issue.severity}`}>
            <span aria-hidden="true">{severityMeta.icon}</span>
            <span>{severityMeta.label}</span>
          </span>
          <span className="pill">{SOURCE_LABELS[issue.source]}</span>
          <span className="pill">{CATEGORY_LABELS[issue.category]}</span>
          <span className="pill">{VERIFICATION_LABELS[issue.verificationStatus]}</span>
        </div>
        <h2 className="issue-detail__title">{issue.message}</h2>
        <p className="issue-detail__location">
          {issue.range
            ? `Vị trí: Dòng ${issue.range.start.line}, cột ${issue.range.start.column} → Dòng ${issue.range.end.line}, cột ${issue.range.end.column}`
            : 'Vấn đề cấp tệp (file-level) — không có tọa độ dòng cụ thể nên không gắn marker giả trong editor.'}
        </p>
        {issue.ruleId && (
          <p className="issue-detail__rule">
            Rule tĩnh: <code>{issue.ruleId}</code>
          </p>
        )}
      </div>

      {issue.evidence && (
        <div className="issue-detail__block">
          <h3>Bằng chứng</h3>
          <p>{issue.evidence}</p>
        </div>
      )}

      {issue.assumptions.length > 0 && (
        <div className="issue-detail__block">
          <h3>Giả định</h3>
          <ul>
            {issue.assumptions.map((assumption) => (
              <li key={assumption}>{assumption}</li>
            ))}
          </ul>
        </div>
      )}

      {issue.explanation ? (
        <div className="issue-detail__block">
          <h3>Giải thích</h3>
          <p>{issue.explanation.summary}</p>
          <p>
            <strong>Nguyên nhân:</strong> {issue.explanation.why}
          </p>
          <p>
            <strong>Tác động:</strong> {issue.explanation.impact}
          </p>
          <p>
            <strong>Gợi ý tự sửa:</strong> {issue.explanation.hint}
          </p>
          <p>
            <strong>Kiến thức liên quan:</strong> {issue.explanation.concept}
          </p>
        </div>
      ) : (
        <p className="issue-detail__contract-note">
          Chưa có giải thích AI cho vấn đề này. Các nút Hint, Explain và Fix sẽ kết nối với endpoint
          thật ở Stage 4/5.
        </p>
      )}

      <div className="issue-detail__actions">
        <Button variant="secondary" size="sm" disabled title="Chờ endpoint Stage 4">
          Hint (Stage 4)
        </Button>
        <Button variant="secondary" size="sm" disabled title="Chờ endpoint Stage 4">
          Explain (Stage 4)
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled
          title={isStale ? 'Code đã thay đổi — cần review lại' : 'Chờ endpoint Stage 5'}
        >
          Fix (Stage 5)
        </Button>
      </div>
    </section>
  );
}
