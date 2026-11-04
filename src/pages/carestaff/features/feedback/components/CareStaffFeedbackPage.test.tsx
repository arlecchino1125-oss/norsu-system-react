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
                rating: 4,
                comment: 'It very helps to the students',
                date: '2026-10-07T08:00:00.000Z',
                context: 'Scholarship Inquiry',
                hasEvaluation: false
            },
            {
                id: 'csm-2',
                student: 'Dannah Kate Vallespin',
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

    it('renders General (CSM) feedback cards and compact rating summary', () => {
        render(<CareStaffFeedbackPage functions={{ showToast: vi.fn() }} />);

        expect(screen.getByText('Feedback Center')).toBeInTheDocument();
        expect(screen.getByText('3.5')).toBeInTheDocument();
        expect(screen.getByText('Angely Tijares')).toBeInTheDocument();
        expect(screen.getByText('Scholarship Inquiry')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Angely Tijares'));
        expect(setViewingCSM).toHaveBeenCalledWith(baseHookData.rawGeneralData[0]);
    });

    it('toggles mobile Criteria & Qualitative Insights in Events view', () => {
        mockUseCareStaffFeedback.mockReturnValue({
            ...baseHookData,
            currentView: 'Events'
        });

        render(<CareStaffFeedbackPage functions={{ showToast: vi.fn() }} />);

        const toggleBtn = screen.getByRole('button', { name: /Criteria & Qualitative Insights/i });
        expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

        fireEvent.click(toggleBtn);
        expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText(/Likert Criteria Statistics/i)).toBeInTheDocument();
    });

    it('shortens course name on mobile inside EvaluationFormModal', () => {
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

        expect(screen.getByText('BSED - Math')).toBeInTheDocument();
        expect(screen.getByText('Bachelor of Secondary Education - Major in Mathematics (BSED - Math)')).toBeInTheDocument();
    });
});

