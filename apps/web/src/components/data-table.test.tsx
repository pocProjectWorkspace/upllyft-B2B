import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type DataTableColumn } from './data-table';

type Row = { id: string; name: string };
const columns: DataTableColumn<Row>[] = [
  { key: 'name', header: 'Name', cell: (r) => r.name },
];
const rows = (n: number): Row[] =>
  Array.from({ length: n }, (_, i) => ({ id: `r${i}`, name: `Row ${i + 1}` }));

describe('DataTable', () => {
  it('renders a skeleton while loading', () => {
    render(
      <DataTable
        columns={columns}
        rows={undefined}
        rowKey={(r) => r.id}
        isLoading
        empty={<p>empty</p>}
      />,
    );
    expect(screen.getByRole('generic', { busy: true })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('renders the empty slot when there are no rows', () => {
    render(
      <DataTable
        columns={columns}
        rows={[]}
        rowKey={(r) => r.id}
        empty={<p>Nothing here</p>}
      />,
    );
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('renders an error state with a working retry', async () => {
    const onRetry = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={undefined}
        rowKey={(r) => r.id}
        isError
        error={new Error('boom')}
        onRetry={onRetry}
        empty={<p>empty</p>}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('boom');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('pages client-side and clamps the page when rows shrink', async () => {
    const { rerender } = render(
      <DataTable
        columns={columns}
        rows={rows(25)}
        rowKey={(r) => r.id}
        pageSize={10}
        empty={<p>empty</p>}
      />,
    );
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    expect(screen.getByText('Row 1')).toBeInTheDocument();
    expect(screen.queryByText('Row 11')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();
    expect(screen.getByText('Row 25')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    // A filter shrinks the set: the page falls back to the last valid one instead of going blank.
    rerender(
      <DataTable
        columns={columns}
        rows={rows(12)}
        rowKey={(r) => r.id}
        pageSize={10}
        empty={<p>empty</p>}
      />,
    );
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.getByText('Row 12')).toBeInTheDocument();
  });

  it('makes rows clickable and keyboard-activatable when onRowClick is set', async () => {
    const onRowClick = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={rows(2)}
        rowKey={(r) => r.id}
        onRowClick={onRowClick}
        empty={<p>empty</p>}
      />,
    );
    const row = screen.getByText('Row 2').closest('tr')!;
    await userEvent.click(row);
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onRowClick).toHaveBeenLastCalledWith({ id: 'r1', name: 'Row 2' });
  });
});
