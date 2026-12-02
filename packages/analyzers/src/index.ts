export interface AnalyzerInput {
  readonly code: string;
  readonly language: 'javascript' | 'typescript';
  readonly runtime: 'node' | 'browser';
}

export interface AnalyzerDiagnostic {
  readonly ruleId: string | null;
  readonly message: string;
  readonly fatal: boolean;
}

export interface LanguageAnalyzer {
  analyze(input: AnalyzerInput): Promise<readonly AnalyzerDiagnostic[]>;
}
