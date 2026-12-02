import type { Issue } from '@codementor/contracts';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Link } from 'react-router-dom';

import { Button } from '../../components/ui/Button.js';
import { Tabs, type TabItem } from '../../components/ui/Tabs.js';
import { ApiClientError } from '../../lib/api-client.js';
import { DiffPanel } from '../diff/DiffPanel.js';
import type { EditorAdapterHandle } from '../editor/editor-adapter.js';
import {
  ResponsiveCodeEditor,
  type EditorModuleLoader,
} from '../editor/ResponsiveCodeEditor.js';
import { IssueDetail } from '../issues/IssueDetail.js';
import { IssueList } from '../issues/IssueList.js';
import { buildEditorMarkersFromIssues } from '../issues/issue-filters.js';
import { useDraftStore } from './draft-store.js';
import { ReviewToolbar } from './ReviewToolbar.js';
import { StatusBar } from './StatusBar.js';
import { useLanguageCatalog, useReviewFlow } from './use-review.js';

export type WorkspaceLayoutMode = 'desktop' | 'tablet' | 'mobile';
type MobileTabId = 'code' | 'issues' | 'diff';
type SidePanelTabId = 'issues' | 'diff';

const MIN_EDITOR_SPLIT_PERCENT = 35;
const MAX_EDITOR_SPLIT_PERCENT = 75;
const DEFAULT_EDITOR_SPLIT_PERCENT = 60;

export interface WorkspacePageProps {
  layoutOverride?: WorkspaceLayoutMode;
  loadDesktopEditor?: EditorModuleLoader;
  loadMobileEditor?: EditorModuleLoader;
}

function detectLayoutMode(): WorkspaceLayoutMode {
  if (typeof window === 'undefined') {
    return 'desktop';
  }
  const width = window.innerWidth;
  if (width >= 1024) {
    return 'desktop';
  }
  if (width >= 768) {
    return 'tablet';
  }
  return 'mobile';
}

function detectPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function WorkspacePage({
  layoutOverride,
  loadDesktopEditor,
  loadMobileEditor,
}: WorkspacePageProps) {
  const code = useDraftStore((state) => state.code);
  const language = useDraftStore((state) => state.language);
  const selectedIssueId = useDraftStore((state) => state.selectedIssueId);
  const setCode = useDraftStore((state) => state.setCode);
  const setSelectedIssueId = useDraftStore((state) => state.setSelectedIssueId);

  const editorRef = useRef<EditorAdapterHandle | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  const [detectedLayout, setDetectedLayout] = useState<WorkspaceLayoutMode>(detectLayoutMode);
  const [prefersDark, setPrefersDark] = useState<boolean>(detectPrefersDark);
  const [mobileTab, setMobileTab] = useState<MobileTabId>('code');
  const [sideTab, setSideTab] = useState<SidePanelTabId>('issues');
  const [tabletPanelOpen, setTabletPanelOpen] = useState(true);
  const [editorSplitPercent, setEditorSplitPercent] = useState(DEFAULT_EDITOR_SPLIT_PERCENT);

  const layoutMode = layoutOverride ?? detectedLayout;

  useEffect(() => {
    if (layoutOverride || typeof window === 'undefined') {
      return;
    }
    const handleResize = () => setDetectedLayout(detectLayoutMode());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [layoutOverride]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (event: MediaQueryListEvent) => setPrefersDark(event.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  const languageCatalogQuery = useLanguageCatalog();
  const reviewFlow = useReviewFlow();

  const issues = useMemo(() => reviewFlow.review?.issues ?? [], [reviewFlow.review]);
  const markers = useMemo(
    () => buildEditorMarkersFromIssues(issues, reviewFlow.isStale),
    [issues, reviewFlow.isStale],
  );

  useEffect(() => {
    if (reviewFlow.isStale) {
      editorRef.current?.clearMarkers();
    }
  }, [reviewFlow.isStale]);

  const selectedIssue = useMemo(
    () => issues.find((issue) => issue.id === selectedIssueId) ?? null,
    [issues, selectedIssueId],
  );

  const handleSelectIssue = useCallback(
    (issue: Issue) => {
      setSelectedIssueId(issue.id);
      if (issue.range && !reviewFlow.isStale) {
        if (layoutMode === 'mobile') {
          setMobileTab('code');
        }
        editorRef.current?.revealRange(issue.range);
      }
    },
    [layoutMode, reviewFlow.isStale, setSelectedIssueId],
  );

  const handleTriggerReview = useCallback(() => {
    void reviewFlow.submitReview();
  }, [reviewFlow]);

  const handleSplitterKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setEditorSplitPercent((prev) => Math.max(MIN_EDITOR_SPLIT_PERCENT, prev - 5));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setEditorSplitPercent((prev) => Math.min(MAX_EDITOR_SPLIT_PERCENT, prev + 5));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setEditorSplitPercent(MIN_EDITOR_SPLIT_PERCENT);
    } else if (event.key === 'End') {
      event.preventDefault();
      setEditorSplitPercent(MAX_EDITOR_SPLIT_PERCENT);
    }
  };

  const handleSplitterPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const container = splitContainerRef.current;
    if (!container) {
      return;
    }
    event.preventDefault();
    const bounds = container.getBoundingClientRect();
    if (bounds.width <= 0) {
      return;
    }

    const onPointerMove = (moveEvent: globalThis.PointerEvent) => {
      const ratio = ((moveEvent.clientX - bounds.left) / bounds.width) * 100;
      const clamped = Math.max(
        MIN_EDITOR_SPLIT_PERCENT,
        Math.min(MAX_EDITOR_SPLIT_PERCENT, Math.round(ratio)),
      );
      setEditorSplitPercent(clamped);
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const catalogNotice = languageCatalogQuery.isError
    ? languageCatalogQuery.error instanceof ApiClientError
      ? `Danh mục ngôn ngữ từ API tạm chưa sẵn sàng (${languageCatalogQuery.error.code}); dùng cấu hình mặc định JS/TS.`
      : 'Không thể tải danh mục ngôn ngữ từ API; dùng cấu hình mặc định JS/TS.'
    : null;

  const activeError = reviewFlow.submitError ?? reviewFlow.pollError;
  const fileTabName = language === 'typescript' ? 'snippet.ts' : 'snippet.js';
  const editorViewport = layoutMode === 'mobile' ? 'mobile' : 'desktop';

  const mobileTabs: readonly TabItem<MobileTabId>[] = [
    { id: 'code', label: 'Code', panelId: 'panel-mobile-code' },
    { id: 'issues', label: 'Issues', badge: issues.length, panelId: 'panel-mobile-issues' },
    { id: 'diff', label: 'Diff', panelId: 'panel-mobile-diff' },
  ];

  const sideTabs: readonly TabItem<SidePanelTabId>[] = [
    { id: 'issues', label: 'Issues', badge: issues.length, panelId: 'panel-side-issues' },
    { id: 'diff', label: 'Diff', panelId: 'panel-side-diff' },
  ];

  const editorPane = (
    <section className="editor-pane" aria-label="Khu vực mã nguồn">
      <div className="editor-pane__header">
        <span className="file-tab">{fileTabName}</span>
        <div className="editor-pane__tools">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editorRef.current?.undo()}
            aria-label="Hoàn tác trong trình soạn thảo"
          >
            Undo
          </Button>
          {layoutMode === 'tablet' && (
            <Button
              variant="secondary"
              size="sm"
              aria-expanded={tabletPanelOpen}
              onClick={() => setTabletPanelOpen((prev) => !prev)}
            >
              {tabletPanelOpen ? 'Ẩn Issues/Diff' : 'Hiện Issues/Diff'}
            </Button>
          )}
        </div>
      </div>
      <div className="editor-pane__body">
        <ResponsiveCodeEditor
          ref={editorRef}
          viewport={editorViewport}
          value={code}
          language={language}
          markers={markers}
          theme={prefersDark ? 'dark' : 'light'}
          onChange={setCode}
          {...(loadDesktopEditor ? { loadDesktopEditor } : {})}
          {...(loadMobileEditor ? { loadMobileEditor } : {})}
        />
      </div>
    </section>
  );

  const issuesAndDetailPane = (
    <div className="issues-stack">
      <IssueList
        issues={issues}
        selectedIssueId={selectedIssueId}
        isStale={reviewFlow.isStale}
        onSelectIssue={handleSelectIssue}
      />
      <IssueDetail issue={selectedIssue} isStale={reviewFlow.isStale} />
    </div>
  );

  return (
    <div className="workspace-shell">
      <header className="workspace-header" aria-label="Điều hướng chính">
        <Link className="brand" to="/" aria-label="CodeMentor AI - Trang chủ">
          <span aria-hidden="true" className="brand-mark">
            {'</>'}
          </span>
          CodeMentor AI
        </Link>
        <nav className="top-nav" aria-label="Điều hướng workspace">
          <Link className="ui-btn ui-btn--ghost ui-btn--sm" to="/">
            Trang chủ
          </Link>
          <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/samples">
            Samples
          </Link>
        </nav>
      </header>

      <main className="workspace-main">
        <ReviewToolbar
          isSubmitting={reviewFlow.isSubmitting}
          onSubmit={handleTriggerReview}
          {...(languageCatalogQuery.data?.languages
            ? { availableLanguages: languageCatalogQuery.data.languages }
            : {})}
          catalogNotice={catalogNotice}
        />

        <StatusBar
          review={reviewFlow.review}
          isSubmitting={reviewFlow.isSubmitting}
          isPolling={reviewFlow.isPolling}
          isStale={reviewFlow.isStale}
          error={activeError}
          onRetryReview={handleTriggerReview}
        />

        {layoutMode === 'mobile' ? (
          <div className="workspace-mobile">
            <Tabs
              label="Khu vực làm việc di động"
              items={mobileTabs}
              activeId={mobileTab}
              onChange={setMobileTab}
            />
            {mobileTab === 'code' && (
              <div
                id="panel-mobile-code"
                role="tabpanel"
                aria-labelledby="tab-code"
                className="workspace-mobile__panel"
              >
                {editorPane}
              </div>
            )}
            {mobileTab === 'issues' && (
              <div
                id="panel-mobile-issues"
                role="tabpanel"
                aria-labelledby="tab-issues"
                className="workspace-mobile__panel"
              >
                {issuesAndDetailPane}
              </div>
            )}
            {mobileTab === 'diff' && (
              <div
                id="panel-mobile-diff"
                role="tabpanel"
                aria-labelledby="tab-diff"
                className="workspace-mobile__panel"
              >
                <DiffPanel suggestion={null} isStale={reviewFlow.isStale} />
              </div>
            )}
          </div>
        ) : (
          <div
            ref={splitContainerRef}
            className="workspace-split"
            style={
              layoutMode === 'desktop'
                ? {
                    gridTemplateColumns: `minmax(0, ${editorSplitPercent}%) 8px minmax(0, ${100 - editorSplitPercent}%)`,
                  }
                : undefined
            }
          >
            {editorPane}

            {layoutMode === 'desktop' && (
              <div
                className="split-resizer"
                role="separator"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label="Thay đổi kích thước khung editor và issues"
                aria-valuemin={MIN_EDITOR_SPLIT_PERCENT}
                aria-valuemax={MAX_EDITOR_SPLIT_PERCENT}
                aria-valuenow={editorSplitPercent}
                onPointerDown={handleSplitterPointerDown}
                onKeyDown={handleSplitterKeyDown}
              />
            )}

            {(layoutMode === 'desktop' || tabletPanelOpen) && (
              <aside className="side-pane" aria-label="Kết quả phân tích và Diff">
                <Tabs
                  label="Khung kết quả phân tích"
                  items={sideTabs}
                  activeId={sideTab}
                  onChange={setSideTab}
                />
                {sideTab === 'issues' ? (
                  <div
                    id="panel-side-issues"
                    role="tabpanel"
                    aria-labelledby="tab-issues"
                    className="side-pane__body"
                  >
                    {issuesAndDetailPane}
                  </div>
                ) : (
                  <div
                    id="panel-side-diff"
                    role="tabpanel"
                    aria-labelledby="tab-diff"
                    className="side-pane__body"
                  >
                    <DiffPanel suggestion={null} isStale={reviewFlow.isStale} />
                  </div>
                )}
              </aside>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
