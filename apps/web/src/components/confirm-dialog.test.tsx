import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  it('shows title and description and calls onConfirm without closing itself', async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="End enrolment?"
        description="Nothing is deleted."
        confirmLabel="End enrolment"
        destructive
        onConfirm={onConfirm}
      />,
    );
    expect(
      screen.getByRole('alertdialog', { name: 'End enrolment?' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Nothing is deleted.')).toBeInTheDocument();

    const action = screen.getByRole('button', { name: 'End enrolment' });
    expect(action.className).toContain('bg-red-600');
    await userEvent.click(action);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    // The caller closes the dialog after the mutation succeeds, not the dialog itself.
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('disables both buttons while busy', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete?"
        busy
        onConfirm={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Working…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});
