import type { Issue } from '@codementor/contracts';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  buildEditorMarkersFromIssues,
  filterIssues,
  type IssueFilterState,
} from './issue-filters.js';
import { IssueList } from './IssueList.js';

const REVIEW_ID = '11111111-1111-4111-8111-111111111111';
const VERSION_ID = '22222222-2222-4222-8222-222222222222';

const SAMPLE_ISSUES: Issue[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    reviewId: REVIEW_ID,
    versionId: VERSION_ID,
    source: 'static',
    ruleId: 'no-undef',
    severity: 'error',
    category: 'correctness',
    range: {
      start: { line: 2, column: 10, offset: 25 },
      end: { line: 2, column: 18, offset: 33 },
    },
    message: "'userName' is not defined.",
    explanation: null,
    evidence: null,
    assumptions: [],
    verificationStatus: 'rule_detected',
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    reviewId: REVIEW_ID,
    versionId: VERSION_ID,
    source: 'ai',
    ruleId: null,
    severity: 'warning',
    category: 'logic',
    range: null,
    message: 'Thiếu xử lý đầu vào rỗng ở cấp tệp.',
    explanation: null,
    evidence: 'Hàm chính không kiểm tra tham số đầu vào.',
    assumptions: ['Giả định đầu vào có thể rỗng'],
    verificationStatus: 'ai_suspected',
  },
];

describe('issue-filters & IssueList', () => {
  it('excludes file-level issues (range=null) and clears all markers when stale', () => {
    const activeMarkers = buildEditorMarkersFromIssues(SAMPLE_ISSUES, false);
    expect(activeMarkers).toHaveLength(1);
    expect(activeMarkers[0]?.id).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');

    const staleMarkers = buildEditorMarkersFromIssues(SAMPLE_ISSUES, true);
    expect(staleMarkers).toHaveLength(0);
  });

  it('filters issues by severity, source, and category', () => {
    const defaultFilters: IssueFilterState = {
      severity: 'all',
      source: 'all',
      category: 'all',
    };
    expect(filterIssues(SAMPLE_ISSUES, defaultFilters)).toHaveLength(2);
    expect(filterIssues(SAMPLE_ISSUES, { ...defaultFilters, severity: 'error' })).toHaveLength(1);
    expect(filterIssues(SAMPLE_ISSUES, { ...defaultFilters, source: 'ai' })).toHaveLength(1);
    expect(filterIssues(SAMPLE_ISSUES, { ...defaultFilters, category: 'logic' })).toHaveLength(1);
  });

  it('renders severity/source/category labels, file-level badge for range=null, and selects issues on click', () => {
    const onSelectIssue = vi.fn();

    render(
      <IssueList
        issues={SAMPLE_ISSUES}
        selectedIssueId={null}
        isStale={false}
        onSelectIssue={onSelectIssue}
      />,
    );

    expect(screen.getByText('Dòng 2:10')).toBeInTheDocument();
    expect(screen.getByText('Cấp tệp (file-level)')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Lọc mức độ/i), { target: { value: 'warning' } });
    expect(screen.queryByText(/'userName' is not defined/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Thiếu xử lý đầu vào rỗng/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Thiếu xử lý đầu vào rỗng/i }));
    expect(onSelectIssue).toHaveBeenCalledWith(SAMPLE_ISSUES[1]);
  });
});
