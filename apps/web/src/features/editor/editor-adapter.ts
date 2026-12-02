import type { IssueSeverity, IssueSource, Language, Range } from '@codementor/contracts';

export const DESKTOP_EDITOR_BREAKPOINT_PX = 768;

export type EditorViewportMode = 'desktop' | 'mobile';

export interface EditorMarker {
  readonly id: string;
  readonly severity: IssueSeverity;
  readonly message: string;
  readonly range: Range;
  readonly source?: IssueSource;
  readonly ruleId?: string | null;
}

export interface EditorAdapterHandle {
  getValue(): string;
  setValue(value: string): void;
  focus(): void;
  revealRange(range: Range): void;
  setMarkers(markers: readonly EditorMarker[]): void;
  clearMarkers(): void;
  undo(): void;
}

export interface EditorAdapterProps {
  value: string;
  language: Language;
  onChange: (value: string) => void;
  markers?: readonly EditorMarker[];
  readOnly?: boolean;
  ariaLabel?: string;
  theme?: 'light' | 'dark';
}
