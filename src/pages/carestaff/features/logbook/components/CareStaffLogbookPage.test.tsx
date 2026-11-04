import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CareStaffLogbookPage from './CareStaffLogbookPage';

const sampleVisits = [
    {
        id: 'visit-1',
        student_id: '420132677',
        student_name: 'Michelle Pasilan',
        reason: 'Scholarship Inquiry',
        time_in: '2026-10-07T13:29:49.000Z',
        time_out: null,
        status: 'Ongoing'
    },
    {
        id: 'visit-2',
        student_id: '420132055',
        student_name: 'Ryan Mahinay',
        reason: 'CARE MANAGEMENT SYSTEM INQUIRY',
        time_in: '2026-10-07T13:26:50.000Z',
        time_out: '2026-10-07T14:00:00.000Z',
        status: 'Completed'
    }
];

vi.mock('../../../../../hooks/usePermissions', () => ({
    usePermissions: () => ({ canPerformAction: () => true })
}));

vi.mock('../../../../../lib/supabase', () => ({
    supabase: {
        channel: () => ({
            on: () => ({ subscribe: () => ({}) })
        }),
        removeChannel: vi.fn()
    }
}));

vi.mock('@tanstack/react-query', () => ({
    useQueryClient: () => ({}),
    useQuery: ({ queryKey }: { queryKey: any[] }) => {
        if (queryKey[0] === 'office-visit-reasons') {
            return {
                data: {
                    active: [{ id: 1, reason: 'Scholarship Inquiry', is_active: true }],
                    inactive: []
                },
                isLoading: false,
                refetch: vi.fn()
            };
        }
        return {
            data: { rows: sampleVisits, count: sampleVisits.length },
            isLoading: false,
            refetch: vi.fn()
        };
    }
}));

describe('CareStaffLogbookPage', () => {
    it('renders office visits, mobile search and status filters, and Manage Reasons modal', () => {
        render(<CareStaffLogbookPage functions={{ showToast: vi.fn() }} />);

        expect(screen.getByText('Office Logbook')).toBeInTheDocument();
        expect(screen.getByText('Michelle Pasilan')).toBeInTheDocument();
        expect(screen.getByText('Ryan Mahinay')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Ongoing' }));
        expect(screen.getByText('Michelle Pasilan')).toBeInTheDocument();
        expect(screen.queryByText('Ryan Mahinay')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'All' }));
        fireEvent.change(screen.getByLabelText('Search office visits'), { target: { value: 'Ryan' } });
        expect(screen.getByText('Ryan Mahinay')).toBeInTheDocument();
        expect(screen.queryByText('Michelle Pasilan')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Manage Reasons/i }));
        expect(screen.getByRole('dialog', { name: 'Manage Visit Reasons' })).toBeInTheDocument();
    });
});

