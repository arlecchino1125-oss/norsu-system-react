import { useEffect, useState } from 'react';
import AccountSecuritySettings from '../../components/AccountSecuritySettings';

type StaffAccountSecurityPageProps = {
    portalLabel: string;
    authEmail: string;
    staffName?: string;
    staffRole?: string;
    staffDepartment?: string;
    requestStaffSecurityOtp: (purpose: 'password_change' | 'email_change', email?: string) => Promise<any>;
    confirmStaffSecurityEmailChange: (email: string, otp: string) => Promise<void>;
    confirmStaffPasswordChange: (password: string, otp: string) => Promise<void>;
    updateStaffProfileName?: (name: string) => Promise<void>;
    showToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
};

export default function StaffAccountSecurityPage({
    portalLabel,
    authEmail,
    staffName,
    staffRole,
    staffDepartment,
    requestStaffSecurityOtp,
    confirmStaffSecurityEmailChange,
    confirmStaffPasswordChange,
    updateStaffProfileName,
    showToast
}: StaffAccountSecurityPageProps) {
    const [profileName, setProfileName] = useState(staffName || portalLabel);
    const [isSavingProfileName, setIsSavingProfileName] = useState(false);

    useEffect(() => {
        setProfileName(staffName || portalLabel);
    }, [staffName, portalLabel]);

    const handleSaveProfileName = async () => {
        if (!updateStaffProfileName) return;

        setIsSavingProfileName(true);
        try {
            await updateStaffProfileName(profileName);
            showToast?.('Profile name updated successfully.');
        } catch (error: any) {
            showToast?.('Failed to update your profile name.', 'error');
        } finally {
            setIsSavingProfileName(false);
        }
    };

    return (
        <div data-care-theme="blue" className="space-y-2.5 md:space-y-6 animate-fade-in">
            <div className="rounded-xl md:rounded-3xl bg-gradient-to-r md:bg-gradient-to-br from-[#0a192f] via-[#112a5c] to-[#0a192f] md:from-slate-900 md:via-blue-900 md:to-indigo-950 px-3.5 py-3 md:p-6 text-white shadow-sm md:shadow-lg md:shadow-blue-900/20 border border-blue-900/40 md:border-0">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-[9.5px] md:text-[11px] font-bold uppercase tracking-[0.18em] md:tracking-[0.2em] text-blue-200/75 md:text-blue-200/70">Profile &amp; Settings</p>
                </div>
                <div className="mt-2 md:mt-4 flex items-center md:items-start gap-2.5 md:gap-4">
                    <div className="flex h-10 w-10 md:h-14 md:w-14 shrink-0 items-center justify-center rounded-xl md:rounded-2xl bg-white/10 border border-white/10 md:border-0 text-xs md:text-lg font-black shadow-sm md:shadow-lg">
                        {(staffName || portalLabel).slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 md:block">
                            <h2 className="text-base md:text-2xl font-extrabold md:font-bold tracking-tight leading-tight truncate">{staffName || portalLabel}</h2>
                            <p className="md:mt-1 text-[10px] md:text-sm max-md:rounded-full max-md:bg-white/10 max-md:border max-md:border-white/15 max-md:px-2 max-md:py-0.5 max-md:font-bold text-blue-100 md:text-blue-100/75">
                                {[staffRole, staffDepartment].filter(Boolean).join(' • ') || portalLabel}
                            </p>
                        </div>
                        <p className="mt-0.5 md:mt-3 text-[11px] md:text-xs text-blue-100/80 md:text-blue-100/75 break-all">
                            Email: <span className="font-semibold text-white">{authEmail || 'Not set'}</span>
                        </p>
                    </div>
                </div>
                <p className="max-md:hidden mt-4 max-w-3xl text-sm text-blue-50/80">
                    Manage your {portalLabel} profile, account security, and account-level preferences from one place.
                </p>
                <div className="mt-2.5 md:mt-5 max-w-xl rounded-xl md:rounded-2xl border border-white/10 bg-white/10 px-2.5 py-2 md:p-4 backdrop-blur-sm">
                    <label htmlFor="staff-profile-name" className="mb-1 md:mb-2 block text-[9.5px] md:text-[11px] font-bold uppercase tracking-[0.15em] md:tracking-[0.18em] text-blue-100/75 md:text-blue-100/70">Profile Name</label>
                    <div className="flex flex-row sm:flex-row items-center gap-1.5 sm:gap-3">
                        <input
                            id="staff-profile-name"
                            type="text"
                            value={profileName}
                            onChange={(event) => setProfileName(event.target.value)}
                            className="min-w-0 flex-1 rounded-lg md:rounded-xl border border-white/15 bg-white/95 px-2.5 py-1.5 md:px-4 md:py-3 text-xs md:text-sm font-semibold text-slate-800 outline-none ring-0 transition-all focus:border-blue-300"
                            placeholder="Enter your display name"
                        />
                        <button
                            type="button"
                            onClick={handleSaveProfileName}
                            disabled={isSavingProfileName}
                            className="shrink-0 rounded-lg md:rounded-xl bg-white px-3 py-1.5 md:px-4 md:py-3 text-xs md:text-sm font-bold text-blue-700 transition-all hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSavingProfileName ? 'Saving...' : 'Save Name'}
                        </button>
                    </div>
                </div>
            </div>
            <div className="rounded-xl md:rounded-3xl border border-slate-200/80 md:border-slate-200/70 bg-white md:bg-white/85 p-3 md:p-6 shadow-2xs md:shadow-sm backdrop-blur-sm">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm md:text-xl font-extrabold md:font-bold text-slate-900">Account Security</h2>
                    <span className="md:hidden rounded-md bg-blue-50 border border-blue-100 px-2 py-0.5 text-[9.5px] font-bold text-blue-700">
                        OTP Protected
                    </span>
                </div>
                <p className="mt-0.5 md:mt-2 max-w-3xl text-[11px] md:text-sm leading-snug md:leading-normal text-slate-500">
                    Keep your {portalLabel} account secure. Any change to your email or password now requires a one-time password sent through email.
                </p>
                <AccountSecuritySettings
                    currentEmail={authEmail}
                    loginLabel="your current email"
                    emailHelperText={`Update your ${portalLabel} email here. The OTP will be sent to the new email address before the change is applied.`}
                    passwordHelperText={`Choose a new password for your ${portalLabel} account. An OTP will be sent to your current email before the password change is accepted.`}
                    requestOtp={requestStaffSecurityOtp}
                    confirmEmailChange={confirmStaffSecurityEmailChange}
                    confirmPasswordChange={confirmStaffPasswordChange}
                    showToast={showToast}
                />
            </div>
        </div>
    );
}
