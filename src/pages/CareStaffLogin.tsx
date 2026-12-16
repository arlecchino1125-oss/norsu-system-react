import React from 'react';
import { User, Lock, CheckCircle, AlertCircle, Eye, EyeOff, Shield, ArrowLeft } from '../components/icons/solarIcons';
import { m, AnimatePresence } from 'framer-motion';
import { useRoleLogin } from '../hooks/auth/useRoleLogin';
import { STAFF_LOGIN_CONFIGS } from './auth/staffLoginConfigs';
import CareLiquidGlassBackdrop from '../components/ui/CareLiquidGlassBackdrop';

const PAGE_VARIANTS = {
    initial: { opacity: 0, y: 15 },
    in: { opacity: 1, y: 0 },
    out: { opacity: 0, y: -15 }
};

export default function CareStaffLogin() {
    const {
        username,
        setUsername,
        password,
        setPassword,
        showPassword,
        setShowPassword,
        loading,
        authLoading,
        toast,
        handleSubmit
    } = useRoleLogin(STAFF_LOGIN_CONFIGS.careStaff);

    return (
        <div data-care-theme="blue" data-care-glass="true" className="relative flex min-h-screen w-full overflow-hidden bg-[#eaf3fe] font-inter selection:bg-blue-500/30">
            <CareLiquidGlassBackdrop variant="login" />

            <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-5 py-6 sm:px-8 sm:py-8 lg:px-10">
                <div className="grid w-full max-w-6xl items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.85fr)] xl:gap-14">
                    {/* Left: Branding & Message */}
                    <div className="flex flex-col justify-center">
                        <m.div
                            initial="initial"
                            animate="in"
                            variants={PAGE_VARIANTS}
                            transition={{ duration: 0.8 }}
                            className="mx-auto w-full max-w-2xl lg:mx-0 lg:max-w-xl"
                        >
                            <div className="mb-5 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-center sm:gap-5">
                                <div className="flex shrink-0 items-center -space-x-3">
                                    <m.img
                                        whileHover={{ y: -2 }}
                                        src="/norsu.png"
                                        alt="NORSU-G Seal"
                                        className="h-16 w-16 rounded-full border-[3px] border-white bg-white object-cover p-1 shadow-xl shadow-sky-900/10 ring-1 ring-sky-200/80 sm:h-24 sm:w-24"
                                    />
                                    <m.img
                                        whileHover={{ y: -2 }}
                                        src="/carecenter.png"
                                        alt="CARE Center Logo"
                                        className="h-16 w-16 rounded-full border-[3px] border-white bg-white object-cover shadow-xl shadow-purple-900/20 ring-1 ring-purple-200/80 sm:h-24 sm:w-24"
                                    />
                                </div>

                                <div className="min-w-0">
                                    <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.22em] text-sky-700">
                                        NORSU-G CARE
                                    </p>
                                    <h2 className="text-4xl font-black leading-none tracking-tight text-slate-900 sm:text-6xl">
                                        CARE Center
                                    </h2>
                                </div>
                            </div>

                            <div className="mb-5 h-1.5 w-24 rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 shadow-lg shadow-blue-500/20 sm:mb-6" />

                            <p className="max-w-xl text-base font-medium leading-7 text-slate-600 sm:text-xl sm:leading-8">
                                Welcome back. Manage student welfare, schedule counseling services, and support our campus community in one calm, secure environment.
                            </p>

                            <div className="mt-8 hidden max-w-xl gap-3 sm:grid sm:grid-cols-3">
                                {[
                                    ['Student care', 'Guided support'],
                                    ['Counseling', 'Clear schedules'],
                                    ['Records', 'Protected access']
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="care-glass-refract rounded-3xl px-4 py-3.5"
                                    >
                                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-600">{label}</p>
                                        <p className="mt-1 text-sm font-extrabold text-slate-900">{value}</p>
                                    </div>
                                ))}
                            </div>
                        </m.div>
                    </div>

                    {/* Right: Login Card */}
                    <div className="flex w-full items-center justify-center lg:justify-end">
                        <m.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                            className="w-full max-w-[430px]"
                        >
                            <div className="care-glass-refract relative overflow-hidden rounded-[2.25rem] p-7 sm:p-9">
                                {/* Specular liquid meniscus arc */}
                                <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent opacity-95" />

                                <div className="mb-8 text-center">
                                    <h1 className="mb-2 text-3xl font-extrabold text-slate-900">Welcome Back</h1>
                                    <p className="text-sm font-semibold text-slate-700">Log in to view your CARE dashboard</p>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    <div className="space-y-2 text-left">
                                        <label htmlFor="care-staff-username" className="block pl-1 text-xs font-extrabold uppercase tracking-[0.18em] text-slate-700">
                                            Username or Email
                                        </label>
                                        <div className="relative group">
                                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500 transition-colors group-focus-within:text-blue-700">
                                                <User size={18} />
                                            </div>
                                            <input
                                                id="care-staff-username"
                                                required
                                                autoComplete="username"
                                                className="w-full rounded-2xl border border-slate-300/80 bg-white/95 py-3.5 pl-12 pr-5 font-semibold text-slate-900 outline-none transition-all placeholder:text-slate-500 focus:border-blue-600 focus:bg-white"
                                                placeholder="CARE Staff ID or email"
                                                value={username}
                                                onChange={e => setUsername(e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2 text-left">
                                        <label htmlFor="care-staff-password" className="block pl-1 text-xs font-extrabold uppercase tracking-[0.18em] text-slate-700">
                                            Password
                                        </label>
                                        <div className="relative group">
                                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500 transition-colors group-focus-within:text-blue-700">
                                                <Lock size={18} />
                                            </div>
                                            <input
                                                id="care-staff-password"
                                                required
                                                type={showPassword ? 'text' : 'password'}
                                                autoComplete="current-password"
                                                className="w-full rounded-2xl border border-slate-300/80 bg-white/95 py-3.5 pl-12 pr-12 font-semibold text-slate-900 outline-none transition-all placeholder:text-slate-500 focus:border-blue-600 focus:bg-white"
                                                placeholder="Enter password"
                                                value={password}
                                                onChange={e => setPassword(e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-500 transition-colors hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                                            >
                                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="pt-3">
                                        <m.button
                                            whileHover={{ y: -2 }}
                                            whileTap={{ scale: 0.99 }}
                                            disabled={loading || authLoading}
                                            type="submit"
                                            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0c2348] via-[#1d4ed8] to-[#0284c7] py-4 font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_34px_-12px_rgba(29,78,216,0.65)] transition-all hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_20px_40px_-12px_rgba(29,78,216,0.75)] focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-70"
                                        >
                                            {loading ? (
                                                <><div className="h-5 w-5 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Authenticating...</>
                                            ) : 'Sign In'}
                                        </m.button>
                                    </div>

                                    <div className="flex items-start gap-3 rounded-2xl border border-white/90 bg-white/75 p-3.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]">
                                        <Shield size={16} className="mt-0.5 shrink-0 text-[#0c2348]" />
                                        <p className="text-xs font-semibold leading-5 text-slate-700">
                                            <span className="font-extrabold text-slate-900">Protected staff access.</span> Use your assigned CARE credentials only.
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-center gap-3 pt-1 text-sm font-extrabold text-slate-500">
                                        <a href="/" className="inline-flex items-center justify-center gap-2 rounded-full px-3 py-1.5 transition-colors hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-500/20">
                                            <ArrowLeft size={16} />
                                            Back to Main Portal
                                        </a>
                                        <span className="text-slate-300">•</span>
                                        <a href="/privacy-policy" className="inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 transition-colors hover:bg-violet-50 hover:text-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-500/20">
                                            Privacy Policy
                                        </a>
                                    </div>
                                </form>
                            </div>
                        </m.div>
                    </div>
                </div>
            </div>

            {/* Custom Toast Notification */}
            <AnimatePresence>
                {toast && (
                    <m.div
                        initial={{ opacity: 0, y: 50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                        className={`fixed bottom-6 right-6 px-6 py-4 rounded-2xl shadow-2xl backdrop-blur-xl border text-white flex items-center gap-4 z-50 ${toast.type === 'error' ? 'bg-rose-500/95 border-rose-400/50' : 'bg-emerald-600/95 border-emerald-500/50'}`}
                    >
                        <div className="text-2xl">{toast.type === 'error' ? <AlertCircle /> : <CheckCircle />}</div>
                        <div>
                            <h4 className="font-bold text-sm tracking-wide">{toast.type === 'error' ? 'Login Failed' : 'Welcome'}</h4>
                            <p className="text-xs font-medium opacity-90">{toast.msg}</p>
                        </div>
                    </m.div>
                )}
            </AnimatePresence>
        </div>
    );
}
