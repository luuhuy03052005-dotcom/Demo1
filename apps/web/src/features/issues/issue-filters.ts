import type {
  Issue,
  IssueCategory,
  IssueSeverity,
  IssueSource,
  VerificationStatus,
} from '@codementor/contracts';

import type { EditorMarker } from '../editor/editor-adapter.js';

export interface IssueFilterState {
  readonly severity: 'all' | IssueSeverity;
  readonly source: 'all' | IssueSource;
  readonly category: 'all' | IssueCategory;
}

export const DEFAULT_ISSUE_FILTERS: IssueFilterState = {
  severity: 'all',
  source: 'all',
  category: 'all',
};

export const SEVERITY_META: Record<
  IssueSeverity,
  { readonly icon: string; readonly label: string }
> = {
  error: { icon: '⛔', label: 'Lỗi' },
  warning: { icon: '⚠️', label: 'Cảnh báo' },
  suggestion: { icon: '💡', label: 'Gợi ý' },
  info: { icon: 'ℹ️', label: 'Thông tin' },
};

export const SOURCE_LABELS: Record<IssueSource, string> = {
  static: 'Static',
  ai: 'AI',
  hybrid: 'Hybrid',
};

export const CATEGORY_LABELS: Record<IssueCategory, string> = {
  syntax: 'Syntax',
  correctness: 'Correctness',
  logic: 'Logic',
  type: 'Type',
  security: 'Security',
  performance: 'Performance',
  readability: 'Readability',
  maintainability: 'Maintainability',
  best_practice: 'Best practice',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  rule_detected: 'Quy tắc tĩnh',
  ai_suspected: 'AI nghi vấn',
  needs_context: 'Cần thêm ngữ cảnh',
};

export function countIssuesBySeverity(issues: readonly Issue[]): Record<IssueSeverity, number> {
  const counts: Record<IssueSeverity, number> = {
    error: 0,
    warning: 0,
    suggestion: 0,
    info: 0,
  };
  for (const issue of issues) {
    counts[issue.severity] += 1;
  }
  return counts;
}

export function filterIssues(
  issues: readonly Issue[],
  filters: IssueFilterState,
): readonly Issue[] {
  return issues.filter((issue) => {
    if (filters.severity !== 'all' && issue.severity !== filters.severity) {
      return false;
    }
    if (filters.source !== 'all' && issue.source !== filters.source) {
      return false;
    }
    if (filters.category !== 'all' && issue.category !== filters.category) {
      return false;
    }
    return true;
  });
}

export function buildEditorMarkersFromIssues(
  issues: readonly Issue[],
  isStale: boolean,
): readonly EditorMarker[] {
  if (isStale) {
    return [];
  }
  const markers: EditorMarker[] = [];
  for (const issue of issues) {
    if (issue.range === null) {
      continue;
    }
    markers.push({
      id: issue.id,
      severity: issue.severity,
      message: issue.message,
      range: issue.range,
      source: issue.source,
      ruleId: issue.ruleId,
    });
  }
  return markers;
}
