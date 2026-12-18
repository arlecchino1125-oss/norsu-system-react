import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CareStaffFeedbackPage from './CareStaffFeedbackPage';

const { mockUseCareStaffFeedback } = vi.hoisted(() => ({
    mockUseCareStaffFeedback: vi.fn()
}));

vi.mock('../hooks/useCareStaffFeedback', () => ({
    FEEDBACK_PAGE_SIZE: 12,
    useCareStaffFeedback: mockUseCareStaffFeedback
}));

describe('CareStaffFeedbackPage', () => {
    const setCurrentView = vi.fn();
    const setEventFilter = vi.fn();
    const setCurrentPage = vi.fn();
    const setViewingEval = vi.fn();
    const setViewingCSM = vi.fn();
    const handleViewEvaluation = vi.fn();

    const baseHookData = {
        currentView: 'General',
        setCurrentView,
        eventFilter: 'All Events',
        setEventFilter,
        currentPage: 1,
        setCurrentPage,
        feedbackTotal: 2,
        items: [
            {
                id: 'csm-1',
                student: 'Angely Tijares',
                student_id: '2026-0001',
                client_type: 'Student',
                rating: 4,
                comment: 'It very helps to the students',
                date: '2026-10-07T08:00:00.000Z',
                context: 'Scholarship Inquiry',
                hasEvaluation: false
            },
            {
                id: 'csm-2',
                student: 'Dannah Kate Vallespin',
                student_id: '2026-0002',
                client_type: 'Student',
                rating: 4,
                comment: 'N/A',
                date: '2026-10-07T09:00:00.000Z',
                context: 'CARE MANAGEMENT SYSTEM INQUIRY',
                hasEvaluation: false
            }
        ],
        rawEventData: [],
        loading: false,
        stats: { avg: 3.5, total: 4, distribution: [0, 0, 0, 2, 2] },
        viewingEval: null,
        setViewingEval,
        rawGeneralData: [
            {
                id: 'csm-1',
                student_name: 'Angely Tijares',
                student_id: '2026-0001',
                email: 'angely@example.com',
                service_availed: 'Scholarship Inquiry',
                client_type: 'Student',
                sex: 'Female',
                age: 20,
                region: 'Region VII',
                created_at: '2026-10-07T08:00:00.000Z',
                sqd0: 4,
                suggestions: 'It very helps to the students'
            }
        ],
        viewingCSM: null,
        setViewingCSM,
        printRef: { current: null },
        criteriaLabels: [
            'Relevance of the activity to the needs/problems of the clientele',
            'Quality of the activity'
        ],
        ccQuestions: [],
        getCcAnswerText: () => '1. Easy to see',
        getEventName: () => 'Orientation',
        getEventRating: () => 4.5,
        handleViewEvaluation,
        eventOptions: ['All Events', 'Orientation'],
        filteredEventRows: [],
        eventCriteriaStats: [
            { label: 'Relevance of the activity to the needs/problems of the clientele', mean: 4.5, responses: 2 }
        ],
        eventOpenText: { best: [], suggestions: [], comments: [] },
        handlePrintEval: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        mockUseCareStaffFeedback.mockReturnValue(baseHookData);
    });

    it('keeps General (CSM) feedback anonymous with only Client Type, Service Availed, Submitted, and Rating columns', () => {
        render(<CareStaffFeedbackPage functions={{ showToast: vi.fn() }} />);

        expect(screen.getByText('Feedback Center')).toBeInTheDocument();
        const headers = screen.getAllByRole('columnheader').map((el) => el.textContent?.trim()).filter(Boolean);
        expect(headers).toEqual(['Client Type', 'Service Availed', 'Submitted', 'Rating']);

        expect(screen.queryByText('Angely Tijares')).not.toBeInTheDocument();
        expect(screen.queryByText('Dannah Kate Vallespin')).not.toBeInTheDocument();
        expect(screen.queryByText('2026-0001')).not.toBeInTheDocument();
        expect(screen.queryByText('2026-0002')).not.toBeInTheDocument();
        expect(screen.getByText('Scholarship Inquiry')).toBeInTheDocument();
        expect(screen.queryByText('It very helps to the students')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('Scholarship Inquiry'));
        expect(setViewingCSM).toHaveBeenCalledWith(baseHookData.rawGeneralData[0]);
        expect(screen.getByText('Anonymous Respondent')).toBeInTheDocument();
        expect(screen.queryByText('Angely Tijares')).not.toBeInTheDocument();
        expect(screen.queryByText('angely@example.com')).not.toBeInTheDocument();
    });

    it('tucks rating distribution and Likert criteria statistics inside the View Insights modal', () => {
        mockUseCareStaffFeedback.mockReturnValue({
            ...baseHookData,
            currentView: 'Events'
        });

        render(<CareStaffFeedbackPage functions={{ showToast: vi.fn() }} />);

        const headers = screen.getAllByRole('columnheader').map((el) => el.textContent?.trim()).filter(Boolean);
        expect(headers).toEqual(['Event / Activity', 'Program', 'Submitted', 'Rating']);
        expect(screen.queryByText('Angely Tijares')).not.toBeInTheDocument();
        expect(screen.queryByText('2026-0001')).not.toBeInTheDocument();
        expect(screen.queryByText(/Likert Criteria Statistics/i)).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /View Insights/i }));
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByText('3.5')).toBeInTheDocument();
        expect(screen.getByText(/Likert Criteria Statistics/i)).toBeInTheDocument();
    });

    it('keeps EvaluationFormModal anonymous while shortening course name on mobile', () => {
        mockUseCareStaffFeedback.mockReturnValue({
            ...baseHookData,
            currentView: 'Events',
            viewingEval: {
                student_name: 'Jenivic Fabillar',
                sex: 'Female',
                college: 'Bachelor of Secondary Education - Major in Mathematics (BSED - Math)',
                date_of_activity: '2026-10-07',
                events: { title: 'Peer Orientation', event_date: '2026-10-07' },
                q1_score: 5,
                q2_score: 4
            }
        });

        render(<CareStaffFeedbackPage functions={{ showToast: vi.fn() }} />);

        expect(screen.queryByText('Jenivic Fabillar')).not.toBeInTheDocument();
        expect(screen.getByText('BSED - Math')).toBeInTheDocument();
        expect(screen.getByText('Bachelor of Secondary Education - Major in Mathematics (BSED - Math)')).toBeInTheDocument();
    });
});

