import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CareStaffAuditLogsPage from './CareStaffAuditLogsPage';

const sampleLogs = [
    {
        id: 1,
        created_at: '2026-10-29T17:43:14.000Z',
        user_name: 'Cejie Bustamante',
        actor_role: 'Care Staff',
        action: 'Archived event or announcement',
        details: { summary: 'Archived Orientation Event' }
    },
    {
        id: 2,
        created_at: '2026-10-29T17:42:00.000Z',
        user_name: 'Dr. Maria Santos',
        actor_role: 'Department Head',
        action: 'Approved peer application',
        details: { summary: 'Approved student 420133095' }
    }
];

vi.mock('../../../../../lib/supabase', () => ({
    supabase: {
        channel: () => ({
            on: () => ({ subscribe: () => ({}) })
        }),
        removeChannel: vi.fn()
    }
}));

vi.mock('@tanstack/react-query', () => ({
    useQueryClient: () => ({ setQueryData: vi.fn() }),
    useQuery: () => ({ data: sampleLogs, isLoading: false })
}));

describe('CareStaffAuditLogsPage', () => {
    it('renders audit log rows without upfront details, opens detail modal on click, and filters by search and role', () => {
        render(<CareStaffAuditLogsPage />);

        expect(screen.getByText('System Audit Logs')).toBeInTheDocument();
        expect(screen.getByText('Cejie Bustamante')).toBeInTheDocument();
        expect(screen.queryByText('Archived Orientation Event')).not.toBeInTheDocument();
        expect(screen.getByText('Dr. Maria Santos')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Cejie Bustamante'));
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByText('Archived Orientation Event')).toBeInTheDocument();
        fireEvent.click(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);

        fireEvent.click(screen.getByRole('button', { name: 'Dept Head' }));
        expect(screen.queryByText('Cejie Bustamante')).not.toBeInTheDocument();
        expect(screen.getByText('Dr. Maria Santos')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'All' }));
        fireEvent.change(screen.getByLabelText('Search audit logs'), { target: { value: 'Orientation' } });
        expect(screen.getByText('Cejie Bustamante')).toBeInTheDocument();
        expect(screen.queryByText('Dr. Maria Santos')).not.toBeInTheDocument();
    });
});

