import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { App } from './App.js';

describe('App', () => {
  it('presents the P0 product scope and a real workspace link', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'CodeMentor AI' })).toBeInTheDocument();
    expect(screen.getAllByText(/JavaScript và TypeScript/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Review code' })).toHaveAttribute('href', '/workspace');
  });
});
