import Editor, { loader, type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';

import type { EditorAdapterHandle, EditorAdapterProps, EditorMarker } from './editor-adapter.js';

loader.config({ monaco });

const MARKER_OWNER = 'codementor-diagnostics';

function mapSeverity(severity: EditorMarker['severity']): monaco.MarkerSeverity {
  switch (severity) {
    case 'error':
      return monaco.MarkerSeverity.Error;
    case 'warning':
      return monaco.MarkerSeverity.Warning;
    case 'suggestion':
      return monaco.MarkerSeverity.Hint;
    case 'info':
      return monaco.MarkerSeverity.Info;
  }
}

const MonacoEditorAdapter = forwardRef<EditorAdapterHandle, EditorAdapterProps>(
  function MonacoEditorAdapter(
    {
      value,
      language,
      onChange,
      markers = [],
      readOnly = false,
      ariaLabel = 'Trình soạn thảo mã nguồn',
      theme = 'light',
    },
    ref,
  ) {
    const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
    const monacoRef = useRef<typeof monaco | null>(null);

    const applyMarkers = useCallback((nextMarkers: readonly EditorMarker[]) => {
      const editorInstance = editorRef.current;
      const monacoInstance = monacoRef.current;
      const model = editorInstance?.getModel();
      if (!monacoInstance || !model) {
        return;
      }

      const markerData: monaco.editor.IMarkerData[] = nextMarkers.map((marker) => ({
        severity: mapSeverity(marker.severity),
        message: marker.message,
        startLineNumber: marker.range.start.line,
        startColumn: marker.range.start.column,
        endLineNumber: marker.range.end.line,
        endColumn: Math.max(marker.range.end.column, marker.range.start.column + 1),
        source: marker.source ?? 'static',
        ...(marker.ruleId ? { code: marker.ruleId } : {}),
      }));

      monacoInstance.editor.setModelMarkers(model, MARKER_OWNER, markerData);
    }, []);

    const clearMarkers = useCallback(() => {
      const model = editorRef.current?.getModel();
      const monacoInstance = monacoRef.current;
      if (!monacoInstance || !model) {
        return;
      }
      monacoInstance.editor.setModelMarkers(model, MARKER_OWNER, []);
    }, []);

    useEffect(() => {
      applyMarkers(markers);
    }, [applyMarkers, markers]);

    const handleMount: OnMount = (editorInstance, monacoInstance) => {
      editorRef.current = editorInstance;
      monacoRef.current = monacoInstance;
      applyMarkers(markers);
    };

    useImperativeHandle(
      ref,
      () => ({
        getValue: () => editorRef.current?.getValue() ?? value,
        setValue: (nextValue: string) => {
          const editorInstance = editorRef.current;
          if (editorInstance && editorInstance.getValue() !== nextValue) {
            editorInstance.setValue(nextValue);
          }
          onChange(nextValue);
        },
        focus: () => {
          editorRef.current?.focus();
        },
        revealRange: (range) => {
          const editorInstance = editorRef.current;
          if (!editorInstance) {
            return;
          }
          const targetRange = {
            startLineNumber: range.start.line,
            startColumn: range.start.column,
            endLineNumber: range.end.line,
            endColumn: Math.max(range.end.column, range.start.column + 1),
          };
          editorInstance.revealRangeInCenter(targetRange);
          editorInstance.setSelection(targetRange);
          editorInstance.focus();
        },
        setMarkers: applyMarkers,
        clearMarkers,
        undo: () => {
          editorRef.current?.trigger('codementor', 'undo', null);
        },
      }),
      [applyMarkers, clearMarkers, onChange, value],
    );

    return (
      <div className="editor-host editor-host--monaco" data-editor-engine="monaco">
        <Editor
          height="100%"
          language={language}
          value={value}
          theme={theme === 'dark' ? 'vs-dark' : 'vs'}
          onMount={handleMount}
          onChange={(nextValue) => onChange(nextValue ?? '')}
          options={{
            ariaLabel,
            automaticLayout: true,
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            fontSize: 14,
            lineNumbers: 'on',
            minimap: { enabled: false },
            readOnly,
            scrollBeyondLastLine: false,
            tabSize: 2,
            wordWrap: 'off',
          }}
        />
      </div>
    );
  },
);

export default MonacoEditorAdapter;
