import { javascript } from '@codemirror/lang-javascript';
import { Compartment, EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, lineNumbers, type DecorationSet } from '@codemirror/view';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';

import type { EditorAdapterHandle, EditorAdapterProps, EditorMarker } from './editor-adapter.js';

const setMarkersEffect = StateEffect.define<readonly EditorMarker[]>();

function buildMarkerDecorations(docLength: number, markers: readonly EditorMarker[]): DecorationSet {
  const ranges = markers
    .map((marker) => {
      const from = Math.max(0, Math.min(marker.range.start.offset, docLength));
      const rawTo = Math.max(from, Math.min(marker.range.end.offset, docLength));
      const to = rawTo > from ? rawTo : Math.min(from + 1, docLength);
      if (to <= from) {
        return null;
      }
      return Decoration.mark({
        class: `cm-issue-marker cm-issue-marker--${marker.severity}`,
        attributes: {
          title: marker.message,
          'data-issue-id': marker.id,
        },
      }).range(from, to);
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.from - b.from || a.to - b.to);

  return Decoration.set(ranges, true);
}

const markerField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, transaction) {
    let next = decorations.map(transaction.changes);
    for (const effect of transaction.effects) {
      if (effect.is(setMarkersEffect)) {
        next = buildMarkerDecorations(transaction.state.doc.length, effect.value);
      }
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const CodeMirrorEditorAdapter = forwardRef<EditorAdapterHandle, EditorAdapterProps>(
  function CodeMirrorEditorAdapter(
    {
      value,
      language,
      onChange,
      markers = [],
      readOnly = false,
      ariaLabel = 'Trình soạn thảo mã nguồn',
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const viewRef = useRef<EditorView | null>(null);
    const onChangeRef = useRef(onChange);
    const historyStackRef = useRef<string[]>([]);
    const isApplyingExternalRef = useRef(false);
    const languageCompartmentRef = useRef(new Compartment());
    const readOnlyCompartmentRef = useRef(new Compartment());

    useEffect(() => {
      onChangeRef.current = onChange;
    }, [onChange]);

    const applyMarkers = useCallback((nextMarkers: readonly EditorMarker[]) => {
      viewRef.current?.dispatch({
        effects: setMarkersEffect.of(nextMarkers),
      });
    }, []);

    const clearMarkers = useCallback(() => {
      viewRef.current?.dispatch({
        effects: setMarkersEffect.of([]),
      });
    }, []);

    useEffect(() => {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      const languageCompartment = languageCompartmentRef.current;
      const readOnlyCompartment = readOnlyCompartmentRef.current;

      const state = EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          markerField,
          languageCompartment.of(javascript({ typescript: language === 'typescript' })),
          readOnlyCompartment.of(EditorState.readOnly.of(readOnly)),
          EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged || isApplyingExternalRef.current) {
              return;
            }
            historyStackRef.current.push(update.startState.doc.toString());
            if (historyStackRef.current.length > 50) {
              historyStackRef.current.shift();
            }
            onChangeRef.current(update.state.doc.toString());
          }),
          EditorView.theme({
            '&': {
              height: '100%',
              fontSize: '14px',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            },
            '.cm-scroller': {
              overflow: 'auto',
            },
          }),
        ],
      });

      const view = new EditorView({
        state,
        parent: container,
      });
      viewRef.current = view;

      return () => {
        view.destroy();
        viewRef.current = null;
      };
      // Mount once; incremental updates flow through dedicated effects below.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      const view = viewRef.current;
      if (!view) {
        return;
      }
      const current = view.state.doc.toString();
      if (current === value) {
        return;
      }
      isApplyingExternalRef.current = true;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
      isApplyingExternalRef.current = false;
    }, [value]);

    useEffect(() => {
      viewRef.current?.dispatch({
        effects: languageCompartmentRef.current.reconfigure(
          javascript({ typescript: language === 'typescript' }),
        ),
      });
    }, [language]);

    useEffect(() => {
      viewRef.current?.dispatch({
        effects: readOnlyCompartmentRef.current.reconfigure(EditorState.readOnly.of(readOnly)),
      });
    }, [readOnly]);

    useEffect(() => {
      applyMarkers(markers);
    }, [applyMarkers, markers]);

    useImperativeHandle(
      ref,
      () => ({
        getValue: () => viewRef.current?.state.doc.toString() ?? value,
        setValue: (nextValue: string) => {
          const view = viewRef.current;
          if (view) {
            const current = view.state.doc.toString();
            if (current !== nextValue) {
              historyStackRef.current.push(current);
              isApplyingExternalRef.current = true;
              view.dispatch({
                changes: { from: 0, to: current.length, insert: nextValue },
              });
              isApplyingExternalRef.current = false;
            }
          }
          onChangeRef.current(nextValue);
        },
        focus: () => {
          viewRef.current?.focus();
        },
        revealRange: (range) => {
          const view = viewRef.current;
          if (!view) {
            return;
          }
          const docLength = view.state.doc.length;
          const anchor = Math.max(0, Math.min(range.start.offset, docLength));
          const head = Math.max(anchor, Math.min(range.end.offset, docLength));
          view.dispatch({
            selection: { anchor, head },
            effects: EditorView.scrollIntoView(anchor, { y: 'center' }),
          });
          view.focus();
        },
        setMarkers: applyMarkers,
        clearMarkers,
        undo: () => {
          const previous = historyStackRef.current.pop();
          const view = viewRef.current;
          if (previous === undefined || !view) {
            return;
          }
          const current = view.state.doc.toString();
          isApplyingExternalRef.current = true;
          view.dispatch({
            changes: { from: 0, to: current.length, insert: previous },
          });
          isApplyingExternalRef.current = false;
          onChangeRef.current(previous);
        },
      }),
      [applyMarkers, clearMarkers, value],
    );

    return (
      <div
        ref={containerRef}
        className="editor-host editor-host--codemirror"
        data-editor-engine="codemirror"
      />
    );
  },
);

export default CodeMirrorEditorAdapter;
