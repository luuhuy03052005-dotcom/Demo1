import type { Sample } from '@codementor/contracts';

import { Button } from '../../components/ui/Button.js';

export interface SampleCardProps {
  sample: Sample;
  onSelect: (sample: Sample) => void;
}

export function SampleCard({ sample, onSelect }: SampleCardProps) {
  return (
    <article className="sample-card">
      <div className="sample-card__header">
        <div className="sample-card__badges">
          <span className="pill pill--lang">{sample.language}</span>
          <span className="pill">{sample.runtime}</span>
          <span className="pill">{sample.category}</span>
          <span className="pill">{sample.difficulty}</span>
        </div>
        <h2 className="sample-card__title">{sample.title}</h2>
        {sample.description && <p className="sample-card__desc">{sample.description}</p>}
      </div>

      {sample.expectedBehavior && (
        <p className="sample-card__expected">
          <strong>Mục tiêu:</strong> {sample.expectedBehavior}
        </p>
      )}

      <pre className="sample-card__preview" aria-label={`Xem trước mã nguồn ${sample.title}`}>
        <code>{sample.code}</code>
      </pre>

      <div className="sample-card__footer">
        <span className="sample-card__rules">
          Lỗi kỳ vọng: {sample.expectedIssues.length > 0 ? sample.expectedIssues.join(', ') : 'Code sạch'}
        </span>
        <Button variant="primary" onClick={() => onSelect(sample)}>
          Mở trong Workspace
        </Button>
      </div>
    </article>
  );
}
