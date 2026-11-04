import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CareStaffSettingsPage from './CareStaffSettingsPage';

describe('CareStaffSettingsPage', () => {
    const defaultProps = {
        session: {
            full_name: 'Cejie Bustamante',
            auth_email: '1@gmail.com',
            user: { email: '1@gmail.com' }
        } as any,
        showToastMessage: vi.fn(),
        requestStaffSecurityOtp: vi.fn().mockResolvedValue({}),
        confirmStaffSecurityEmailChange: vi.fn().mockResolvedValue(undefined),
        confirmStaffPasswordChange: vi.fn().mockResolvedValue(undefined),
        updateStaffProfileName: vi.fn().mockResolvedValue(undefined),
        studentActivationPolicy: {
            requireEnrollmentKey: true,
            updatedAt: null,
            updatedBy: null
        },
        isLoadingStudentActivationPolicy: false,
        isSavingStudentActivationPolicy: false,
        toggleStudentActivationPolicy: vi.fn()
    };

    it('renders profile identity, inline profile name editor, and student activation policy toggle', () => {
        render(<CareStaffSettingsPage {...defaultProps} />);

        expect(screen.getByText('Cejie Bustamante')).toBeInTheDocument();
        expect(screen.getByText('Care Staff')).toBeInTheDocument();
        expect(screen.getByLabelText('Profile Name')).toHaveValue('Cejie Bustamante');

        const toggleBtn = screen.getByRole('button', { name: 'Toggle enrollment key requirement' });
        expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(toggleBtn);
        expect(defaultProps.toggleStudentActivationPolicy).toHaveBeenCalledTimes(1);
    });

    it('switches mobile Account Security tabs between Email Address and Password', () => {
        render(<CareStaffSettingsPage {...defaultProps} />);

        const emailTab = screen.getByRole('button', { name: 'Email Address' });
        const passwordTab = screen.getByRole('button', { name: 'Password' });

        expect(emailTab).toHaveClass('bg-purple-600');
        fireEvent.click(passwordTab);
        expect(passwordTab).toHaveClass('bg-purple-600');
    });
});

