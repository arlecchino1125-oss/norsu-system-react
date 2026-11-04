import React from 'react';

const INPUT_CLASS = 'w-full appearance-auto rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-5 text-slate-700 shadow-sm outline-none transition-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 sm:rounded-lg sm:py-2';
const PRIMARY_BUTTON_CLASS = 'inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-blue-500 to-sky-400 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition-all hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5';
const SECONDARY_BUTTON_CLASS = 'inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition-all hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5';

const maskEmail = (email: string) => {
    const normalizedEmail = String(email || '').trim();
    const [localPart, domainPart] = normalizedEmail.split('@');

    if (!localPart || !domainPart) {
        return normalizedEmail ? '********' : 'No email yet';
    }

    const domainSegments = domainPart.split('.');
    const domainName = domainSegments.shift() || '';
    const maskedLocal = localPart.length <= 2
        ? `${localPart[0] || ''}***`
        : `${localPart[0]}${'*'.repeat(Math.max(3, Math.min(8, localPart.length - 2)))}${localPart[localPart.length - 1]}`;
    const maskedDomain = `${domainName[0] || ''}***`;
    const suffix = domainSegments.length > 0 ? `.${domainSegments.join('.')}` : '';

    return `${maskedLocal}@${maskedDomain}${suffix}`;
};

type OtpRequestResult = {
    maskedEmail?: string;
    expiresInMinutes?: number;
};

type AccountSecuritySettingsProps = {
    currentEmail: string;
    loginLabel: string;
    emailHelperText: string;
    passwordHelperText: string;
    requestOtp: (purpose: 'password_change' | 'email_change', email?: string) => Promise<OtpRequestResult | void>;
    confirmEmailChange: (email: string, otp: string) => Promise<void>;
    confirmPasswordChange: (password: string, otp: string) => Promise<void>;
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
};

export default function AccountSecuritySettings({
    currentEmail,
    loginLabel,
    emailHelperText,
    passwordHelperText,
    requestOtp,
    confirmEmailChange,
    confirmPasswordChange,
    showToast
}: AccountSecuritySettingsProps) {
    const [securityEmail, setSecurityEmail] = React.useState('');
    const [emailOtp, setEmailOtp] = React.useState('');
    const [passwordOtp, setPasswordOtp] = React.useState('');
    const [newPassword, setNewPassword] = React.useState('');
    const [confirmPassword, setConfirmPassword] = React.useState('');
    const [emailOtpInfo, setEmailOtpInfo] = React.useState<OtpRequestResult | null>(null);
    const [passwordOtpInfo, setPasswordOtpInfo] = React.useState<OtpRequestResult | null>(null);
    const [isSendingEmailOtp, setIsSendingEmailOtp] = React.useState(false);
    const [isConfirmingEmail, setIsConfirmingEmail] = React.useState(false);
    const [isSendingPasswordOtp, setIsSendingPasswordOtp] = React.useState(false);
    const [isConfirmingPassword, setIsConfirmingPassword] = React.useState(false);
    const [activeMobileSection, setActiveMobileSection] = React.useState<'email' | 'password'>('email');

    const emailOtpHint = emailOtpInfo?.maskedEmail
        ? `OTP sent to ${emailOtpInfo.maskedEmail}${emailOtpInfo.expiresInMinutes ? ` and expires in ${emailOtpInfo.expiresInMinutes} minutes.` : '.'}`
        : '';
    const passwordOtpHint = passwordOtpInfo?.maskedEmail
        ? `OTP sent to ${passwordOtpInfo.maskedEmail}${passwordOtpInfo.expiresInMinutes ? ` and expires in ${passwordOtpInfo.expiresInMinutes} minutes.` : '.'}`
        : '';

    const handleRequestEmailOtp = async () => {
        const normalizedEmail = String(securityEmail || '').trim().toLowerCase();
        if (!normalizedEmail) {
            showToast?.('Email is required.', 'error');
            return;
        }

        setIsSendingEmailOtp(true);
        try {
            const result = await requestOtp('email_change', normalizedEmail);
            setEmailOtpInfo(result || {});
            setEmailOtp('');
            showToast?.('Verification code sent to your new email address.');
        } catch {
            showToast?.('Failed to send the email verification code.', 'error');
        } finally {
            setIsSendingEmailOtp(false);
        }
    };

    const handleConfirmEmailChange = async () => {
        const normalizedEmail = String(securityEmail || '').trim().toLowerCase();
        const normalizedOtp = String(emailOtp || '').trim();

        if (!normalizedEmail) {
            showToast?.('Email is required.', 'error');
            return;
        }

        if (!normalizedOtp) {
            showToast?.('Enter the OTP sent to your email.', 'error');
            return;
        }

        setIsConfirmingEmail(true);
        try {
            await confirmEmailChange(normalizedEmail, normalizedOtp);
            setSecurityEmail('');
            setEmailOtp('');
            setEmailOtpInfo(null);
            showToast?.('Email updated.');
        } catch {
            showToast?.('Failed to update your email.', 'error');
        } finally {
            setIsConfirmingEmail(false);
        }
    };

    const handleRequestPasswordOtp = async () => {
        setIsSendingPasswordOtp(true);
        try {
            const result = await requestOtp('password_change');
            setPasswordOtpInfo(result || {});
            setPasswordOtp('');
            showToast?.('Verification code sent to your current email.');
        } catch {
            showToast?.('Failed to send the password OTP.', 'error');
        } finally {
            setIsSendingPasswordOtp(false);
        }
    };

    const handleConfirmPasswordChange = async () => {
        if (newPassword.length < 8) {
            showToast?.('Password must be at least 8 characters.', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            showToast?.('Passwords do not match.', 'error');
            return;
        }

        const normalizedOtp = String(passwordOtp || '').trim();
        if (!normalizedOtp) {
            showToast?.('Enter the OTP sent to your email.', 'error');
            return;
        }

        setIsConfirmingPassword(true);
        try {
            await confirmPasswordChange(newPassword, normalizedOtp);
            setPasswordOtp('');
            setPasswordOtpInfo(null);
            setNewPassword('');
            setConfirmPassword('');
            showToast?.('Password updated.');
        } catch {
            showToast?.('Failed to update your password.', 'error');
        } finally {
            setIsConfirmingPassword(false);
        }
    };

    return (
        <div className="mt-2.5 sm:mt-6">
            <div className="md:hidden grid grid-cols-2 gap-1 rounded-xl bg-slate-100/90 border border-slate-200/70 p-1 mb-2.5">
                <button
                    type="button"
                    onClick={() => setActiveMobileSection('email')}
                    className={`rounded-lg py-1.5 px-2.5 text-[11px] font-bold transition-all ${
                        activeMobileSection === 'email'
                            ? 'bg-purple-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                    Email Address
                </button>
                <button
                    type="button"
                    onClick={() => setActiveMobileSection('password')}
                    className={`rounded-lg py-1.5 px-2.5 text-[11px] font-bold transition-all ${
                        activeMobileSection === 'password'
                            ? 'bg-purple-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                    Password
                </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
            <div className={`${activeMobileSection === 'email' ? 'block' : 'max-md:hidden md:block'} rounded-xl md:rounded-2xl border border-blue-100/60 bg-blue-50/40 p-3 sm:p-5`}>
                <div className="flex max-md:items-center max-md:justify-between md:block gap-2">
                    <p className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.16em] sm:tracking-[0.18em] text-blue-500">Email</p>
                    <p className="max-md:rounded-md max-md:bg-white/90 max-md:border max-md:border-blue-100 max-md:px-2 max-md:py-0.5 max-md:text-[10.5px] max-md:font-mono md:mt-2 break-all text-xs font-semibold text-slate-800 sm:text-sm">{maskEmail(currentEmail)}</p>
                </div>
                <p className="mt-1.5 md:mt-2 text-[11px] md:text-xs leading-snug md:leading-normal text-slate-500">{emailHelperText}</p>
                <div className="mt-2.5 md:mt-4 space-y-2.5 md:space-y-3">
                    <div>
                        <label htmlFor="account-security-new-email" className="mb-1 block text-[10px] md:text-[11px] font-bold uppercase text-slate-400">New Email</label>
                        <div className="flex max-md:flex-row max-md:items-center gap-2 md:block">
                            <input
                                id="account-security-new-email"
                                type="email"
                                value={securityEmail}
                                onChange={(event) => setSecurityEmail(event.target.value)}
                                className={`${INPUT_CLASS} max-md:py-1.5 max-md:text-xs max-md:rounded-lg`}
                                placeholder="name@example.com"
                            />
                            <button
                                type="button"
                                onClick={handleRequestEmailOtp}
                                disabled={isSendingEmailOtp || isConfirmingEmail}
                                className={`${PRIMARY_BUTTON_CLASS} max-md:w-auto max-md:shrink-0 max-md:px-3 max-md:py-1.5 max-md:text-xs max-md:rounded-lg md:mt-3`}
                            >
                                {isSendingEmailOtp ? 'Sending OTP...' : 'Send OTP'}
                            </button>
                        </div>
                    </div>
                    {emailOtpInfo && (
                        <div className="rounded-xl border border-blue-100 bg-white/80 p-3 md:p-4">
                            <p className="text-[11px] md:text-xs font-medium text-slate-500">{emailOtpHint}</p>
                            <div className="mt-2 md:mt-3">
                                <label htmlFor="account-security-email-otp" className="mb-1 block text-[10px] md:text-[11px] font-bold uppercase text-slate-400">OTP Code</label>
                                <input
                                    id="account-security-email-otp"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={emailOtp}
                                    onChange={(event) => setEmailOtp(event.target.value)}
                                    className={`${INPUT_CLASS} max-md:py-1.5 max-md:text-xs`}
                                    placeholder="Enter 6-digit OTP"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleConfirmEmailChange}
                                disabled={isConfirmingEmail || isSendingEmailOtp}
                                className={`${PRIMARY_BUTTON_CLASS} mt-2.5 md:mt-3 max-md:py-1.5 max-md:text-xs`}
                            >
                                {isConfirmingEmail ? 'Confirming Email...' : 'Confirm Email Update'}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className={`${activeMobileSection === 'password' ? 'block' : 'max-md:hidden md:block'} rounded-xl md:rounded-2xl border border-slate-200 bg-slate-50/80 p-3 sm:p-5`}>
                <p className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.16em] sm:tracking-[0.18em] text-slate-500">Password</p>
                <p className="mt-1.5 md:mt-2 text-[11px] md:text-xs leading-snug md:leading-normal text-slate-500">{passwordHelperText}</p>
                <div className="mt-2.5 md:mt-4 space-y-2.5 md:space-y-3">
                    <button
                        type="button"
                        onClick={handleRequestPasswordOtp}
                        disabled={isSendingPasswordOtp || isConfirmingPassword}
                        className={`${SECONDARY_BUTTON_CLASS} max-md:py-1.5 max-md:text-xs max-md:rounded-lg`}
                    >
                        {isSendingPasswordOtp ? 'Sending OTP...' : `Send OTP to ${loginLabel}`}
                    </button>
                    {passwordOtpInfo && (
                        <div className="rounded-xl border border-slate-200 bg-white p-3 md:p-4">
                            <p className="text-[11px] md:text-xs font-medium text-slate-500">{passwordOtpHint}</p>
                            <div className="mt-2.5 md:mt-3 space-y-2.5 md:space-y-3">
                                <div>
                                    <label htmlFor="account-security-password-otp" className="mb-1 block text-[10px] md:text-[11px] font-bold uppercase text-slate-400">OTP Code</label>
                                    <input
                                        id="account-security-password-otp"
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={6}
                                        value={passwordOtp}
                                        onChange={(event) => setPasswordOtp(event.target.value)}
                                        className={`${INPUT_CLASS} max-md:py-1.5 max-md:text-xs`}
                                        placeholder="Enter 6-digit OTP"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="account-security-new-password" className="mb-1 block text-[10px] md:text-[11px] font-bold uppercase text-slate-400">New Password</label>
                                    <input
                                        id="account-security-new-password"
                                        type="password"
                                        value={newPassword}
                                        onChange={(event) => setNewPassword(event.target.value)}
                                        className={`${INPUT_CLASS} max-md:py-1.5 max-md:text-xs`}
                                        placeholder="At least 8 characters"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="account-security-confirm-password" className="mb-1 block text-[10px] md:text-[11px] font-bold uppercase text-slate-400">Confirm Password</label>
                                    <input
                                        id="account-security-confirm-password"
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(event) => setConfirmPassword(event.target.value)}
                                        className={`${INPUT_CLASS} max-md:py-1.5 max-md:text-xs`}
                                        placeholder="Re-enter new password"
                                    />
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleConfirmPasswordChange}
                                disabled={isConfirmingPassword || isSendingPasswordOtp}
                                className={`${SECONDARY_BUTTON_CLASS} mt-2.5 md:mt-3 max-md:py-1.5 max-md:text-xs`}
                            >
                                {isConfirmingPassword ? 'Confirming Password...' : 'Confirm Password Change'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
            </div>
        </div>
    );
}
