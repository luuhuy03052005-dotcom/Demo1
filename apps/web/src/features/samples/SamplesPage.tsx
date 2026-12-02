import type { IssueCategory, Language, Sample } from '@codementor/contracts';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useApiClient } from '../../app/providers.js';
import { Button } from '../../components/ui/Button.js';
import { SelectField, type SelectOption } from '../../components/ui/SelectField.js';
import { ApiClientError } from '../../lib/api-client.js';
import { isDraftDirty, useDraftStore } from '../workspace/draft-store.js';
import { SampleCard } from './SampleCard.js';

type LanguageFilter = 'all' | Language;
type CategoryFilter = 'all' | IssueCategory;

const LANGUAGE_FILTER_OPTIONS: readonly SelectOption<LanguageFilter>[] = [
  { value: 'all', label: 'Tất cả ngôn ngữ' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
];

const CATEGORY_FILTER_OPTIONS: readonly SelectOption<CategoryFilter>[] = [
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

export function SamplesPage() {
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const loadSample = useDraftStore((state) => state.loadSample);

  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const queryFilters = {
    language: languageFilter === 'all' ? undefined : languageFilter,
    category: categoryFilter === 'all' ? undefined : categoryFilter,
  };

  const samplesQuery = useQuery({
    queryKey: ['samples', languageFilter, categoryFilter],
    queryFn: ({ signal }) => apiClient.getSamples(queryFilters, signal),
  });

  const handleSelectSample = (sample: Sample) => {
    const currentDraft = useDraftStore.getState();
    if (isDraftDirty(currentDraft)) {
      const confirmed = window.confirm(
        'Bạn đang có thay đổi chưa lưu trong Workspace. Nạp sample này sẽ thay thế mã nguồn hiện tại. Bạn có chắc muốn tiếp tục?',
      );
      if (!confirmed) {
        return;
      }
    }

    loadSample(sample);
    navigate('/workspace');
  };

  return (
    <div className="page-shell">
      <header className="site-header" aria-label="Điều hướng chính">
        <Link className="brand" to="/" aria-label="CodeMentor AI - Trang chủ">
          <span aria-hidden="true" className="brand-mark">
            {'</>'}
          </span>
          CodeMentor AI
        </Link>
        <nav className="top-nav" aria-label="Điều hướng trang">
          <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/workspace">
            Về Workspace
          </Link>
        </nav>
      </header>

      <main className="samples-main">
        <div className="samples-header">
          <div>
            <p className="eyebrow">Ví dụ học tập có đáp án</p>
            <h1>Thư viện Sample</h1>
            <p className="samples-subtitle">
              Chọn ví dụ để nạp nhanh mã nguồn, ngôn ngữ, runtime và mô tả hành vi vào Workspace.
              Dữ liệu được tải trực tiếp từ <code>/api/v1/samples</code>.
            </p>
          </div>
          <div className="samples-filters">
            <SelectField
              id="samples-language-filter"
              label="Ngôn ngữ"
              value={languageFilter}
              options={LANGUAGE_FILTER_OPTIONS}
              onChange={setLanguageFilter}
            />
            <SelectField
              id="samples-category-filter"
              label="Nhóm lỗi"
              value={categoryFilter}
              options={CATEGORY_FILTER_OPTIONS}
              onChange={setCategoryFilter}
            />
          </div>
        </div>

        {samplesQuery.isPending && (
          <div className="state-banner" role="status" aria-live="polite">
            Đang tải danh sách sample từ máy chủ...
          </div>
        )}

        {samplesQuery.isError && (
          <div className="state-banner state-banner--error" role="alert">
            <div>
              <strong>Không thể tải danh sách sample.</strong>
              <p>
                {samplesQuery.error instanceof ApiClientError
                  ? `${samplesQuery.error.message} (${samplesQuery.error.code})`
                  : 'Đã xảy ra lỗi khi gọi API /api/v1/samples.'}
              </p>
            </div>
            <Button variant="secondary" onClick={() => void samplesQuery.refetch()}>
              Thử lại
            </Button>
          </div>
        )}

        {samplesQuery.isSuccess && samplesQuery.data.samples.length === 0 && (
          <div className="state-banner" role="status">
            Không có sample nào phù hợp với bộ lọc hiện tại.
          </div>
        )}

        {samplesQuery.isSuccess && samplesQuery.data.samples.length > 0 && (
          <section className="samples-grid" aria-label="Danh sách sample">
            {samplesQuery.data.samples.map((sample) => (
              <SampleCard key={sample.id} sample={sample} onSelect={handleSelectSample} />
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
