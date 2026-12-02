import { render, screen, waitFor } from '@testing-library/react';
import { createRef, forwardRef, useImperativeHandle } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { EditorAdapterHandle, EditorAdapterProps } from './editor-adapter.js';
import { ResponsiveCodeEditor } from './ResponsiveCodeEditor.js';

const StubMonaco = forwardRef<EditorAdapterHandle, EditorAdapterProps>(function StubMonaco(
  { value, onChange, markers },
  ref,
) {
  useImperativeHandle(ref, () => ({
    getValue: () => value,
    setValue: (next) => onChange(next),
    focus: vi.fn(),
    revealRange: vi.fn(),
    setMarkers: vi.fn(),
    clearMarkers: vi.fn(),
    undo: vi.fn(),
  }));

  return (
    <div data-testid="monaco-adapter" data-marker-count={markers?.length ?? 0}>
      {value}
    </div>
  );
});

const StubCodeMirror = forwardRef<EditorAdapterHandle, EditorAdapterProps>(function StubCodeMirror(
  { value, onChange, markers },
  ref,
) {
  useImperativeHandle(ref, () => ({
    getValue: () => value,
    setValue: (next) => onChange(next),
    focus: vi.fn(),
    revealRange: vi.fn(),
    setMarkers: vi.fn(),
    clearMarkers: vi.fn(),
    undo: vi.fn(),
  }));

  return (
    <div data-testid="codemirror-adapter" data-marker-count={markers?.length ?? 0}>
      {value}
    </div>
  );
});

describe('ResponsiveCodeEditor', () => {
  it('mounts only the Monaco adapter on desktop viewports', async () => {
    const editorRef = createRef<EditorAdapterHandle>();

    render(
      <ResponsiveCodeEditor
        ref={editorRef}
        viewport="desktop"
        value="const desktop = true;"
        language="javascript"
        onChange={vi.fn()}
        loadDesktopEditor={async () => ({ default: StubMonaco })}
        loadMobileEditor={async () => ({ default: StubCodeMirror })}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('monaco-adapter')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('codemirror-adapter')).not.toBeInTheDocument();
    expect(editorRef.current?.getValue()).toBe('const desktop = true;');
  });

  it('mounts only the CodeMirror adapter on mobile viewports', async () => {
    const editorRef = createRef<EditorAdapterHandle>();

    render(
      <ResponsiveCodeEditor
        ref={editorRef}
        viewport="mobile"
        value="const mobile = true;"
        language="typescript"
        onChange={vi.fn()}
        loadDesktopEditor={async () => ({ default: StubMonaco })}
        loadMobileEditor={async () => ({ default: StubCodeMirror })}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('codemirror-adapter')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('monaco-adapter')).not.toBeInTheDocument();
    expect(editorRef.current?.getValue()).toBe('const mobile = true;');
  });
});
