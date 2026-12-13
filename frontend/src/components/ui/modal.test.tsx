import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './modal';

function renderModal() {
  return render(
    <>
      <button type="button">Behind the dialog</button>
      <Modal title="Edit event" onClose={vi.fn()}>
        <input aria-label="First field" autoFocus />
        <button type="button">Cancel</button>
        <button type="button">Save</button>
      </Modal>
    </>,
  );
}

describe('Modal', () => {
  it('keeps Tab inside the dialog, wrapping from the last control to the first', async () => {
    renderModal();
    const user = userEvent.setup();
    expect(screen.getByLabelText('First field')).toHaveFocus();

    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText('First field')).toHaveFocus();
  });

  it('wraps Shift+Tab from the first control to the last', async () => {
    renderModal();
    const user = userEvent.setup();

    await user.tab({ shift: true });

    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
  });

  it('stops the page behind from scrolling while open, and restores it on close', () => {
    document.body.style.overflow = 'auto';
    const view = renderModal();
    expect(document.body.style.overflow).toBe('hidden');

    view.unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});
