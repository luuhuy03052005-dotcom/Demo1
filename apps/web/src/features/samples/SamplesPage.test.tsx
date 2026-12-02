import type { Sample } from '@codementor/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppProviders } from '../../app/providers.js';
import { ApiClientError, type ApiClient } from '../../lib/api-client.js';
import { createAppQueryClient } from '../../lib/query-client.js';
import { useDraftStore } from '../workspace/draft-store.js';
import { SamplesPage } from './SamplesPage.js';

const TEST_SAMPLES: Sample[] = [
  {
    id: 'js-no-undef-01',
    title: 'Biến chưa khai báo',
    description: 'Ví dụ lỗi no-undef cơ bản',
    category: 'correctness',
    difficulty: 'beginner',
    language: 'javascript',
    runtime: 'browser',
    code: 'function greet() {\n  return userName;\n}',
    expectedBehavior: 'Trả về tên người dùng.',
    expectedIssues: ['no-undef'],
  },
  {
    id: 'ts-unused-02',
    title: 'Biến không sử dụng trong TypeScript',
    description: 'Ví dụ lỗi no-unused-vars',
    category: 'maintainability',
    difficulty: 'intermediate',
    language: 'typescript',
    runtime: 'node',
    code: 'const unusedValue: number = 10;\nexport const ready = true;',
    expectedBehavior: 'Không còn biến thừa.',
    expectedIssues: ['@typescript-eslint/no-unused-vars'],
  },
];

function createStubApiClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    getLanguages: vi.fn().mockResolvedValue({ languages: [] }),
    getSamples: vi.fn().mockResolvedValue({ samples: TEST_SAMPLES }),
    createReview: vi.fn(),
    getReview: vi.fn(),
    ...overrides,
  };
}

function renderSamples(apiClient: ApiClient) {
  const queryClient = createAppQueryClient();
  return render(
    <AppProviders apiClient={apiClient} queryClient={queryClient}>
      <MemoryRouter initialEntries={['/samples']}>
        <Routes>
          <Route path="/samples" element={<SamplesPage />} />
          <Route path="/workspace" element={<div data-testid="workspace-destination">Workspace</div>} />
        </Routes>
      </MemoryRouter>
    </AppProviders>,
  );
}

describe('SamplesPage', () => {
  beforeEach(() => {
    useDraftStore.getState().resetDraft();
  });

  it('shows loading state and then renders real samples from API', async () => {
    let resolveSamples: ((value: { samples: Sample[] }) => void) | undefined;
    const apiClient = createStubApiClient({
      getSamples: vi.fn(
        () =>
          new Promise<{ samples: Sample[] }>((resolve) => {
            resolveSamples = resolve;
          }),
      ),
    });

    renderSamples(apiClient);
    expect(screen.getByRole('status')).toHaveTextContent(/Đang tải danh sách sample/i);

    resolveSamples?.({ samples: TEST_SAMPLES });

    await waitFor(() => {
      expect(screen.getByText('Biến chưa khai báo')).toBeInTheDocument();
    });
    expect(screen.getByText('Biến không sử dụng trong TypeScript')).toBeInTheDocument();
  });

  it('shows a truthful API error instead of fake samples when the endpoint fails', async () => {
    const apiClient = createStubApiClient({
      getSamples: vi.fn().mockRejectedValue(
        new ApiClientError({
          status: 404,
          code: 'HTTP_404',
          message: 'Cannot GET /api/v1/samples',
        }),
      ),
    });

    renderSamples(apiClient);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Không thể tải danh sách sample/i);
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/HTTP_404/i);
    expect(screen.queryByText('Biến chưa khai báo')).not.toBeInTheDocument();
  });

  it('loads a sample directly without confirmation when the draft is clean', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const apiClient = createStubApiClient();

    renderSamples(apiClient);

    await waitFor(() => {
      expect(screen.getByText('Biến chưa khai báo')).toBeInTheDocument();
    });

    const [firstButton] = screen.getAllByRole('button', { name: /Mở trong Workspace/i });
    expect(firstButton).toBeDefined();
    if (!firstButton) {
      throw new Error('Expected at least one load button');
    }
    fireEvent.click(firstButton);

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('workspace-destination')).toBeInTheDocument();
    expect(useDraftStore.getState().activeSampleId).toBe('js-no-undef-01');
    expect(useDraftStore.getState().code).toBe('function greet() {\n  return userName;\n}');

    confirmSpy.mockRestore();
  });

  it('preserves a dirty draft when confirmation is cancelled and replaces it when confirmed', async () => {
    useDraftStore.getState().setCode('const myUnsavedWork = 123;');
    const confirmSpy = vi.spyOn(window, 'confirm');
    const apiClient = createStubApiClient();

    renderSamples(apiClient);

    await waitFor(() => {
      expect(screen.getByText('Biến chưa khai báo')).toBeInTheDocument();
    });

    confirmSpy.mockReturnValueOnce(false);
    const [firstButton] = screen.getAllByRole('button', { name: /Mở trong Workspace/i });
    expect(firstButton).toBeDefined();
    if (!firstButton) {
      throw new Error('Expected at least one load button');
    }
    fireEvent.click(firstButton);

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(useDraftStore.getState().code).toBe('const myUnsavedWork = 123;');
    expect(screen.queryByTestId('workspace-destination')).not.toBeInTheDocument();

    confirmSpy.mockReturnValueOnce(true);
    fireEvent.click(firstButton);

    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(useDraftStore.getState().code).toBe('function greet() {\n  return userName;\n}');
    expect(screen.getByTestId('workspace-destination')).toBeInTheDocument();

    confirmSpy.mockRestore();
  });
});
