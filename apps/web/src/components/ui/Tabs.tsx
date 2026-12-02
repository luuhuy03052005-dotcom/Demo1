import type { KeyboardEvent } from 'react';

import { cn } from '../../lib/utils.js';

export interface TabItem<T extends string = string> {
  readonly id: T;
  readonly label: string;
  readonly badge?: string | number;
  readonly panelId: string;
}

export interface TabsProps<T extends string = string> {
  label: string;
  items: readonly TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
}

export function Tabs<T extends string>({
  label,
  items,
  activeId,
  onChange,
  className,
}: TabsProps<T>) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length === 0) {
      return;
    }
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = items.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = items[nextIndex];
      if (target) {
        onChange(target.id);
      }
    }
  };

  return (
    <div className={cn('ui-tabs', className)} role="tablist" aria-label={label}>
      {items.map((item, index) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            id={`tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={item.panelId}
            tabIndex={selected ? 0 : -1}
            className={cn('ui-tabs__tab', selected && 'ui-tabs__tab--active')}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && <span className="ui-tabs__badge">{item.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}
