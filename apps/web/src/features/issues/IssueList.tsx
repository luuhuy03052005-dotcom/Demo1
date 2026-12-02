import type { Issue, IssueCategory, IssueSeverity, IssueSource } from '@codementor/contracts';
import { useState } from 'react';

import { SelectField, type SelectOption } from '../../components/ui/SelectField.js';
import { cn } from '../../lib/utils.js';
import {
  CATEGORY_LABELS,
  DEFAULT_ISSUE_FILTERS,
  SEVERITY_META,
  SOURCE_LABELS,
  VERIFICATION_LABELS,
  countIssuesBySeverity,
  filterIssues,
  type IssueFilterState,
} from './issue-filters.js';

const SEVERITY_FILTER_OPTIONS: readonly SelectOption<'all' | IssueSeverity>[] = [
  { value: 'all', label: 'Tất cả mức độ' },
  { value: 'error', label: 'Lỗi (error)' },
  { value: 'warning', label: 'Cảnh báo (warning)' },
  { value: 'suggestion', label: 'Gợi ý (suggestion)' },
  { value: 'info', label: 'Thông tin (info)' },
];

const SOURCE_FILTER_OPTIONS: readonly SelectOption<'all' | IssueSource>[] = [
  { value: 'all', label: 'Tất cả nguồn' },
  { value: 'static', label: 'Static' },
  { value: 'ai', label: 'AI' },
  { value: 'hybrid', label: 'Hybrid' },
];

const CATEGORY_FILTER_OPTIONS: readonly SelectOption<'all' | IssueCategory>[] = [
  { value: 'all', label: 'Tất cả nhóm lỗi' },
  { value: 'syntax', label: 'Syntax' },
  { value: 'correctness', label: 'Correctness' },
  { value: 'logic', label: 'Logic' },
  { value: 'type', label: 'Type' },
  { value: 'security', label: 'Security' },
  { value: 'performance', label: 'Performance' },
  { value: 'readability', label: 'Readability' },
  { value: 'maintainability', label: 'Maintainability' },
  { value: 'best_practice', label: 'Best practice' },
];

export interface IssueListProps {
  issues: readonly Issue[];
  selectedIssueId: string | null;
  isStale: boolean;
  onSelectIssue: (issue: Issue) => void;
}

export function IssueList({ issues, selectedIssueId, isStale, onSelectIssue }: IssueListProps) {
  const [filters, setFilters] = useState<IssueFilterState>(DEFAULT_ISSUE_FILTERS);

  const counts = countIssuesBySeverity(issues);
  const visibleIssues = filterIssues(issues, filters);

  return (
    <section className="issue-list-panel" aria-label="Danh sách vấn đề">
      <div className="issue-counts" aria-label="Tổng hợp mức độ vấn đề">
        {(['error', 'warning', 'suggestion', 'info'] as const).map((severity) => (
          <span key={severity} className={cn('severity-pill', `severity-pill--${severity}`)}>
            <span aria-hidden="true">{SEVERITY_META[severity].icon}</span>
            <span>
              {SEVERITY_META[severity].label}: {counts[severity]}
            </span>
          </span>
        ))}
      </div>

      <div className="issue-filters">
        <SelectField
          id="issue-filter-severity"
          label="Lọc mức độ"
          value={filters.severity}
          options={SEVERITY_FILTER_OPTIONS}
          onChange={(severity) => setFilters((prev) => ({ ...prev, severity }))}
        />
        <SelectField
          id="issue-filter-source"
          label="Lọc nguồn"
          value={filters.source}
          options={SOURCE_FILTER_OPTIONS}
          onChange={(source) => setFilters((prev) => ({ ...prev, source }))}
        />
        <SelectField
          id="issue-filter-category"
          label="Lọc nhóm lỗi"
          value={filters.category}
          options={CATEGORY_FILTER_OPTIONS}
          onChange={(category) => setFilters((prev) => ({ ...prev, category }))}
        />
      </div>

      {issues.length === 0 ? (
        <p className="issue-empty">
          Chưa có vấn đề nào hiển thị. Chạy review để kiểm tra mã nguồn hiện tại.
        </p>
      ) : visibleIssues.length === 0 ? (
        <p className="issue-empty">Không có vấn đề nào khớp với bộ lọc đang chọn.</p>
      ) : (
        <ul className="issue-items">
          {visibleIssues.map((issue) => {
            const isSelected = issue.id === selectedIssueId;
            const severityMeta = SEVERITY_META[issue.severity];
            const locationText = issue.range
              ? `Dòng ${issue.range.start.line}:${issue.range.start.column}`
              : 'Cấp tệp (file-level)';

            return (
              <li key={issue.id}>
                <button
                  type="button"
                  className={cn(
                    'issue-item',
                    isSelected && 'issue-item--selected',
                    isStale && 'issue-item--stale',
                  )}
                  aria-pressed={isSelected}
                  onClick={() => onSelectIssue(issue)}
                >
                  <div className="issue-item__meta">
                    <span className={cn('severity-pill', `severity-pill--${issue.severity}`)}>
                      <span aria-hidden="true">{severityMeta.icon}</span>
                      <span>{severityMeta.label}</span>
                    </span>
                    <span className="pill">{SOURCE_LABELS[issue.source]}</span>
                    <span className="pill">{CATEGORY_LABELS[issue.category]}</span>
                    <span className="pill">{VERIFICATION_LABELS[issue.verificationStatus]}</span>
                    {issue.ruleId && <code className="rule-id">{issue.ruleId}</code>}
                  </div>
                  <p className="issue-item__message">{issue.message}</p>
                  <span className="issue-item__location">{locationText}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
