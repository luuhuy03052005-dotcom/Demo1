import type { Suggestion } from '@codementor/contracts';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DiffPanel } from './DiffPanel.js';

const SAMPLE_SUGGESTION: Suggestion = {
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  issueId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  baseVersionId: '22222222-2222-4222-8222-222222222222',
  startOffset: 0,
  endOffset: 10,
  originalText: 'return userName;',
  replacementText: 'return currentUserName;',
  status: 'VALIDATED',
  candidateHash: 'b'.repeat(64),
};

describe('DiffPanel', () => {
  it('renders an honest empty state when no suggestion exists', () => {
    render(<DiffPanel suggestion={null} isStale={false} />);

    expect(screen.getByText(/Chưa có bản vá để xem diff/i)).toBeInTheDocument();
  });

  it('blocks Accept when validation reports new issues or code is stale', () => {
    const onAccept = vi.fn();
    const onReject = vi.fn();

    const { rerender } = render(
      <DiffPanel
        suggestion={SAMPLE_SUGGESTION}
        validation={{
          resolvedCount: 1,
          remainingCount: 0,
          newIssues: ['no-unused-vars'],
        }}
        isStale={false}
        onAccept={onAccept}
        onReject={onReject}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/no-unused-vars/);
    expect(screen.getByRole('button', { name: /Accept patch/i })).toBeDisabled();

    rerender(
      <DiffPanel
        suggestion={SAMPLE_SUGGESTION}
        validation={{
          resolvedCount: 1,
          remainingCount: 0,
          newIssues: [],
        }}
        isStale={true}
        onAccept={onAccept}
        onReject={onReject}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/Code đã thay đổi/i);
    expect(screen.getByRole('button', { name: /Accept patch/i })).toBeDisabled();

    rerender(
      <DiffPanel
        suggestion={SAMPLE_SUGGESTION}
        validation={{
          resolvedCount: 1,
          remainingCount: 0,
          newIssues: [],
        }}
        isStale={false}
        onAccept={onAccept}
        onReject={onReject}
      />,
    );

    const acceptBtn = screen.getByRole('button', { name: /Accept patch/i });
    expect(acceptBtn).toBeEnabled();
    fireEvent.click(acceptBtn);
    expect(onAccept).toHaveBeenCalledTimes(1);
  });
});
