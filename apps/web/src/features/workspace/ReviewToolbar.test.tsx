import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDraftStore } from './draft-store.js';
import { ReviewToolbar } from './ReviewToolbar.js';

function renderToolbar(props: Partial<Parameters<typeof ReviewToolbar>[0]> = {}) {
  const onSubmit = props.onSubmit ?? vi.fn();
  const result = render(
    <MemoryRouter>
      <ReviewToolbar isSubmitting={false} onSubmit={onSubmit} {...props} />
    </MemoryRouter>,
  );
  return { ...result, onSubmit };
}

describe('ReviewToolbar', () => {
  beforeEach(() => {
    useDraftStore.getState().resetDraft();
  });

  it('disables Review with inline validation when code is empty and enables it in static mode without consent', () => {
    const { onSubmit } = renderToolbar();

    const reviewButton = screen.getByRole('button', { name: /Review code/i });
    expect(reviewButton).toBeDisabled();
    expect(screen.getByText(/Nhập mã nguồn để bắt đầu review/i)).toBeInTheDocument();

    act(() => {
      useDraftStore.getState().setCode('const x = 1;');
    });

    expect(screen.getByRole('button', { name: /Review code/i })).toBeEnabled();
    expect(screen.queryByRole('checkbox', { name: /đồng ý gửi mã nguồn/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Review code/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('requires explicit third-party AI consent in hybrid mode before allowing submission', () => {
    useDraftStore.getState().setCode('const total = a + b;');
    renderToolbar();

    fireEvent.change(screen.getByLabelText(/Chế độ review/i), { target: { value: 'hybrid' } });

    expect(
      screen.getByText(/Chế độ Hybrid sẽ gửi mã nguồn đến dịch vụ Gemini bên thứ ba/i),
    ).toBeInTheDocument();
    const reviewButton = screen.getByRole('button', { name: /Review code/i });
    expect(reviewButton).toBeDisabled();

    const consentCheckbox = screen.getByRole('checkbox', { name: /đồng ý gửi mã nguồn/i });
    fireEvent.click(consentCheckbox);

    expect(reviewButton).toBeEnabled();
  });

  it('enforces the 1000-character expected behavior limit and blocks submission when exceeded', () => {
    useDraftStore.getState().setCode('function sum(a, b) { return a - b; }');
    renderToolbar();

    const toggleExpected = screen.getByRole('button', { name: /Hành vi mong muốn/i });
    fireEvent.click(toggleExpected);

    const textarea = screen.getByLabelText(/Mô tả hành vi mong muốn/i);
    fireEvent.change(textarea, { target: { value: 'a'.repeat(1_001) } });

    expect(screen.getByText(/tối đa 1\.000 ký tự/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Review code/i })).toBeDisabled();
  });

  it('disables Review button while an active submission is in progress', () => {
    useDraftStore.getState().setCode('const ok = true;');
    renderToolbar({ isSubmitting: true });

    const reviewButton = screen.getByRole('button', { name: /Đang review/i });
    expect(reviewButton).toBeDisabled();
  });
});
