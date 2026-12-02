import {
  Suspense,
  forwardRef,
  lazy,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from 'react';

import {
  DESKTOP_EDITOR_BREAKPOINT_PX,
  type EditorAdapterHandle,
  type EditorAdapterProps,
  type EditorViewportMode,
} from './editor-adapter.js';

type EditorComponent =
  | ForwardRefExoticComponent<EditorAdapterProps & RefAttributes<EditorAdapterHandle>>
  | ComponentType<EditorAdapterProps & RefAttributes<EditorAdapterHandle>>;

export type EditorModuleLoader = () => Promise<{ default: EditorComponent }>;

export interface ResponsiveCodeEditorProps extends EditorAdapterProps {
  viewport?: EditorViewportMode;
  loadDesktopEditor?: EditorModuleLoader;
  loadMobileEditor?: EditorModuleLoader;
}

const defaultDesktopLoader: EditorModuleLoader = () => import('./MonacoEditorAdapter.js');
const defaultMobileLoader: EditorModuleLoader = () => import('./CodeMirrorEditorAdapter.js');

const DefaultDesktopEditor = lazy(defaultDesktopLoader);
const DefaultMobileEditor = lazy(defaultMobileLoader);

function detectViewportMode(): EditorViewportMode {
  if (typeof window === 'undefined') {
    return 'desktop';
  }
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia(`(min-width: ${DESKTOP_EDITOR_BREAKPOINT_PX}px)`).matches
      ? 'desktop'
      : 'mobile';
  }
  return window.innerWidth >= DESKTOP_EDITOR_BREAKPOINT_PX ? 'desktop' : 'mobile';
}

export const ResponsiveCodeEditor = forwardRef<EditorAdapterHandle, ResponsiveCodeEditorProps>(
  function ResponsiveCodeEditor(
    { viewport, loadDesktopEditor, loadMobileEditor, ...editorProps },
    ref,
  ) {
    const [detectedViewport, setDetectedViewport] = useState<EditorViewportMode>(detectViewportMode);

    useEffect(() => {
      if (viewport || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return;
      }
      const mediaQuery = window.matchMedia(`(min-width: ${DESKTOP_EDITOR_BREAKPOINT_PX}px)`);
      const handleChange = (event: MediaQueryListEvent) => {
        setDetectedViewport(event.matches ? 'desktop' : 'mobile');
      };
      setDetectedViewport(mediaQuery.matches ? 'desktop' : 'mobile');
      mediaQuery.addEventListener('change', handleChange);
      return () => {
        mediaQuery.removeEventListener('change', handleChange);
      };
    }, [viewport]);

    const activeViewport = viewport ?? detectedViewport;

    const DesktopEditor = useMemo(
      () => (loadDesktopEditor ? lazy(loadDesktopEditor) : DefaultDesktopEditor),
      [loadDesktopEditor],
    );

    const MobileEditor = useMemo(
      () => (loadMobileEditor ? lazy(loadMobileEditor) : DefaultMobileEditor),
      [loadMobileEditor],
    );

    const ActiveEditor = activeViewport === 'desktop' ? DesktopEditor : MobileEditor;

    return (
      <Suspense
        fallback={
          <div className="editor-loading" role="status" aria-live="polite">
            Đang tải trình soạn thảo mã nguồn...
          </div>
        }
      >
        <ActiveEditor ref={ref} {...editorProps} />
      </Suspense>
    );
  },
);
