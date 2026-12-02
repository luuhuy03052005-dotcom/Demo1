import {
  MAX_CODE_BYTES,
  MAX_CODE_LINES,
  ReviewInputSchema,
  countSourceLines,
  countUtf8Bytes,
  normalizeSourceText,
  type Language,
  type LanguageCatalogEntry,
  type LearnerLevel,
  type ReviewMode,
  type Runtime,
} from '@codementor/contracts';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '../../components/ui/Button.js';
import { SelectField, type SelectOption } from '../../components/ui/SelectField.js';
import { useDraftStore } from './draft-store.js';

const MAX_EXPECTED_BEHAVIOR_LENGTH = 1_000;
const DUMMY_VALIDATION_UUID = '00000000-0000-4000-8000-000000000000';

const DEFAULT_LANGUAGE_OPTIONS: readonly SelectOption<Language>[] = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
];

const RUNTIME_OPTIONS: readonly SelectOption<Runtime>[] = [
  { value: 'node', label: 'Node.js' },
  { value: 'browser', label: 'Browser' },
];

const LEVEL_OPTIONS: readonly SelectOption<LearnerLevel>[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const MODE_OPTIONS: readonly SelectOption<ReviewMode>[] = [
  { value: 'static', label: 'Static only (ESLint)' },
  { value: 'hybrid', label: 'Hybrid (Static + Gemini AI)' },
];

export interface ReviewToolbarProps {
  isSubmitting: boolean;
  onSubmit: () => void;
  availableLanguages?: readonly LanguageCatalogEntry[];
  catalogNotice?: string | null;
}

export interface DraftValidationResult {
  readonly isValid: boolean;
  readonly messages: readonly string[];
  readonly lineCount: number;
  readonly byteCount: number;
}

// eslint-disable-next-line react-refresh/only-export-components
export function validateReviewDraft(params: {
  code: string;
  language: Language;
  runtime: Runtime;
  level: LearnerLevel;
  mode: ReviewMode;
  aiConsent: boolean;
  expectedBehavior: string;
}): DraftValidationResult {
  const normalized = normalizeSourceText(params.code);
  const lineCount = normalized.length === 0 ? 0 : countSourceLines(normalized);
  const byteCount = countUtf8Bytes(normalized);
  const messages: string[] = [];

  if (normalized.trim().length === 0) {
    messages.push('Nhập mã nguồn để bắt đầu review.');
  }
  if (lineCount > MAX_CODE_LINES) {
    messages.push(`Mã nguồn vượt quá giới hạn ${MAX_CODE_LINES} dòng (${lineCount} dòng).`);
  }
  if (byteCount > MAX_CODE_BYTES) {
    messages.push(
      `Mã nguồn vượt quá giới hạn ${Math.floor(MAX_CODE_BYTES / 1024)} KiB (${byteCount} bytes).`,
    );
  }
  if (params.expectedBehavior.length > MAX_EXPECTED_BEHAVIOR_LENGTH) {
    messages.push('Mô tả hành vi mong muốn tối đa 1.000 ký tự.');
  }
  if (params.mode === 'hybrid' && !params.aiConsent) {
    messages.push('Chế độ Hybrid yêu cầu đồng ý gửi mã nguồn đến dịch vụ Gemini bên thứ ba.');
  }

  const schemaCheck = ReviewInputSchema.safeParse({
    language: params.language,
    runtime: params.runtime,
    code: params.code,
    expectedBehavior:
      params.expectedBehavior.trim().length > 0 ? params.expectedBehavior : undefined,
    level: params.level,
    mode: params.mode,
    aiConsent: params.aiConsent,
    clientRequestId: DUMMY_VALIDATION_UUID,
  });

  if (!schemaCheck.success && messages.length === 0) {
    for (const issue of schemaCheck.error.issues) {
      messages.push(issue.message);
    }
  }

  return {
    isValid: messages.length === 0 && schemaCheck.success,
    messages,
    lineCount,
    byteCount,
  };
}

export function ReviewToolbar({
  isSubmitting,
  onSubmit,
  availableLanguages,
  catalogNotice,
}: ReviewToolbarProps) {
  const code = useDraftStore((state) => state.code);
  const language = useDraftStore((state) => state.language);
  const runtime = useDraftStore((state) => state.runtime);
  const level = useDraftStore((state) => state.level);
  const mode = useDraftStore((state) => state.mode);
  const aiConsent = useDraftStore((state) => state.aiConsent);
  const expectedBehavior = useDraftStore((state) => state.expectedBehavior);

  const setLanguage = useDraftStore((state) => state.setLanguage);
  const setRuntime = useDraftStore((state) => state.setRuntime);
  const setLevel = useDraftStore((state) => state.setLevel);
  const setMode = useDraftStore((state) => state.setMode);
  const setAiConsent = useDraftStore((state) => state.setAiConsent);
  const setExpectedBehavior = useDraftStore((state) => state.setExpectedBehavior);

  const [expectedExpanded, setExpectedExpanded] = useState(expectedBehavior.length > 0);

  const languageOptions: readonly SelectOption<Language>[] =
    availableLanguages && availableLanguages.length > 0
      ? availableLanguages.map((entry) => ({
          value: entry.id,
          label: entry.label,
          disabled: !entry.enabled,
        }))
      : DEFAULT_LANGUAGE_OPTIONS;

  const activeLanguageEntry = availableLanguages?.find((entry) => entry.id === language);
  const runtimeOptions: readonly SelectOption<Runtime>[] = activeLanguageEntry
    ? RUNTIME_OPTIONS.map((option) => ({
        ...option,
        disabled: !activeLanguageEntry.runtimes.includes(option.value),
      }))
    : RUNTIME_OPTIONS;

  const validation = validateReviewDraft({
    code,
    language,
    runtime,
    level,
    mode,
    aiConsent,
    expectedBehavior,
  });

  const submitDisabled = isSubmitting || !validation.isValid;

  return (
    <section className="review-toolbar" aria-label="Cấu hình review mã nguồn">
      <div className="review-toolbar__row">
        <div className="review-toolbar__controls">
          <SelectField
            id="review-language"
            label="Ngôn ngữ"
            value={language}
            options={languageOptions}
            onChange={setLanguage}
            disabled={isSubmitting}
          />
          <SelectField
            id="review-runtime"
            label="Runtime"
            value={runtime}
            options={runtimeOptions}
            onChange={setRuntime}
            disabled={isSubmitting}
          />
          <SelectField
            id="review-level"
            label="Trình độ"
            value={level}
            options={LEVEL_OPTIONS}
            onChange={setLevel}
            disabled={isSubmitting}
          />
          <SelectField
            id="review-mode"
            label="Chế độ review"
            value={mode}
            options={MODE_OPTIONS}
            onChange={setMode}
            disabled={isSubmitting}
          />
        </div>

        <div className="review-toolbar__actions">
          <Link className="ui-btn ui-btn--secondary ui-btn--md" to="/samples">
            Sample
          </Link>
          <Button
            variant="ghost"
            aria-expanded={expectedExpanded}
            aria-controls="expected-behavior-panel"
            onClick={() => setExpectedExpanded((prev) => !prev)}
          >
            Hành vi mong muốn
          </Button>
          <Button variant="primary" disabled={submitDisabled} onClick={onSubmit}>
            {isSubmitting ? 'Đang review...' : 'Review code'}
          </Button>
        </div>
      </div>

      {expectedExpanded && (
        <div id="expected-behavior-panel" className="review-toolbar__expected">
          <div className="review-toolbar__expected-header">
            <label htmlFor="expected-behavior-input" className="ui-field__label">
              Mô tả hành vi mong muốn (tùy chọn)
            </label>
            <span
              className={
                expectedBehavior.length > MAX_EXPECTED_BEHAVIOR_LENGTH
                  ? 'char-counter char-counter--error'
                  : 'char-counter'
              }
            >
              {expectedBehavior.length}/1.000
            </span>
          </div>
          <textarea
            id="expected-behavior-input"
            className="ui-textarea"
            rows={2}
            value={expectedBehavior}
            disabled={isSubmitting}
            placeholder="Ví dụ: Hàm cần trả về tổng các số chẵn trong mảng và trả 0 nếu mảng rỗng."
            onChange={(event) => setExpectedBehavior(event.target.value)}
          />
        </div>
      )}

      {mode === 'hybrid' && (
        <div className="review-toolbar__consent" role="region" aria-label="Xác nhận gửi mã đến AI">
          <p className="review-toolbar__consent-note">
            Chế độ Hybrid sẽ gửi mã nguồn đến dịch vụ Gemini bên thứ ba sau khi phân tích tĩnh hoàn
            tất. Không dán API key, mật khẩu hoặc dữ liệu nhạy cảm.
          </p>
          <label className="consent-checkbox">
            <input
              type="checkbox"
              checked={aiConsent}
              disabled={isSubmitting}
              onChange={(event) => setAiConsent(event.target.checked)}
            />
            <span>Tôi đồng ý gửi mã nguồn này đến dịch vụ Gemini bên thứ ba cho lần review này</span>
          </label>
        </div>
      )}

      <div className="review-toolbar__meta">
        <span className="draft-metrics">
          {validation.lineCount}/{MAX_CODE_LINES} dòng · {(validation.byteCount / 1024).toFixed(1)}
          /50.0 KiB
        </span>
        {catalogNotice && <span className="catalog-notice">{catalogNotice}</span>}
        {validation.messages.length > 0 && (
          <p className="validation-inline" role="status" aria-live="polite">
            {validation.messages[0]}
          </p>
        )}
      </div>
    </section>
  );
}
