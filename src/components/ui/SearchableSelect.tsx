import React, { useId, useMemo, useRef, useState } from 'react';
import { Search, ChevronDown, X, Check, Loader2, Plus } from 'lucide-react';
import { createPortal } from 'react-dom';
import { m, AnimatePresence } from 'framer-motion';

export interface SelectOption {
    label: string;
    value: string;
}

interface SearchableSelectProps {
    id?: string;
    label: string;
    value: string;
    options: SelectOption[];
    onChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    helperText?: string;
    required?: boolean;
    searchable?: boolean;
    allowCustomValue?: boolean;
    isLoading?: boolean;
    hideLabel?: boolean;
    onSearchChange?: (searchTerm: string) => void;
    className?: string;
    disabled?: boolean;
    onDisabledClick?: () => void;
}

export default function SearchableSelect({
    id,
    label,
    value,
    options,
    onChange,
    placeholder = 'Select an option',
    searchPlaceholder = 'Search...',
    helperText,
    required = false,
    searchable = true,
    allowCustomValue = false,
    isLoading = false,
    hideLabel = false,
    onSearchChange,
    className = '',
    disabled = false,
    onDisabledClick
}: SearchableSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const generatedId = useId();
    const controlId = id || generatedId;

    const selectedOption = options.find(opt => opt.value === value);
    const displayValue = selectedOption ? selectedOption.label : (value ? value : '');

    const filteredOptions = useMemo(() => {
        const trimmed = searchTerm.trim().toLowerCase();
        if (!trimmed) return options;
        const tokens = trimmed.split(/\s+/).filter(Boolean);
        return options.filter(opt => {
            const hay = `${opt.label} ${opt.value}`.toLowerCase();
            return tokens.every(token => hay.includes(token));
        });
    }, [options, searchTerm]);

    const trimmedSearch = searchTerm.trim();
    const hasExactMatch = Boolean(
        trimmedSearch &&
        options.some(
            opt =>
                opt.value.toLowerCase() === trimmedSearch.toLowerCase() ||
                opt.label.toLowerCase() === trimmedSearch.toLowerCase()
        )
    );

    const handleSelect = (optionValue: string) => {
        onChange(optionValue);
        setIsOpen(false);
        setSearchTerm('');
        onSearchChange?.('');
    };

    const handleSearchInput = (nextValue: string) => {
        setSearchTerm(nextValue);
        onSearchChange?.(nextValue);
    };

    const handleClose = (e?: React.MouseEvent) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        setIsOpen(false);
        setSearchTerm('');
        onSearchChange?.('');
    };

    const handleClick = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (disabled) {
            if (onDisabledClick) onDisabledClick();
            return;
        }
        setIsOpen(true);
    };

    return (
        <div className={`${hideLabel ? '' : 'space-y-1.5'} relative ${className}`} ref={containerRef}>
            <div className={hideLabel ? 'sr-only' : 'flex justify-between items-center px-1'}>
                <label htmlFor={controlId} className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    {label} {required && <span className="text-rose-500">*</span>}
                </label>
            </div>

            <button
                id={controlId}
                type="button"
                onClick={handleClick}
                className={`w-full px-4 py-3 sm:py-2.5 bg-slate-50 border rounded-xl text-left transition-all duration-200 flex items-center justify-between gap-2 ${
                    disabled 
                        ? 'border-slate-200 cursor-not-allowed opacity-70' 
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-100 cursor-pointer focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none'
                }`}
            >
                <span className={`text-sm sm:text-[13px] line-clamp-2 leading-tight ${!displayValue ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                    {displayValue || placeholder}
                </span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-indigo-500' : 'text-slate-400'}`} />
            </button>

            {createPortal(
                <AnimatePresence>
                    {isOpen && (
                        <div className="fixed inset-0 z-[10010] flex items-center justify-center p-4 sm:p-6 pointer-events-auto">
                            {/* Backdrop */}
                            <m.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.15 }}
                                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                            >
                                <button
                                    type="button"
                                    aria-label="Close options"
                                    className="absolute inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400"
                                    onClick={handleClose}
                                />
                            </m.div>
                            
                            {/* Modal Box */}
                            <m.div
                                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                                transition={{ duration: 0.2, type: 'spring', bounce: 0.25 }}
                                className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] sm:max-h-[80vh]"
                            >
                                {/* Modal Header */}
                                <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
                                    <div className="min-w-0 pr-2">
                                        <h3 className="font-bold text-slate-800 truncate">{placeholder}</h3>
                                        {helperText && (
                                            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{helperText}</p>
                                        )}
                                    </div>
                                    <button type="button" aria-label="Close options" onClick={handleClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors shrink-0">
                                        <X size={20} />
                                    </button>
                                </div>

                                {searchable && (
                                    <div className="p-3 border-b border-slate-100 bg-white">
                                        <div className="relative">
                                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                            <input
                                                autoFocus
                                                type="text"
                                                className="w-full pl-10 pr-9 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:border-indigo-400 focus:bg-white transition-all focus:ring-4 focus:ring-indigo-500/10 placeholder:text-slate-400"
                                                placeholder={searchPlaceholder}
                                                value={searchTerm}
                                                onChange={(e) => handleSearchInput(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && allowCustomValue && trimmedSearch && filteredOptions.length === 0) {
                                                        e.preventDefault();
                                                        handleSelect(trimmedSearch);
                                                    }
                                                }}
                                            />
                                            {isLoading && (
                                                <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-500 animate-spin" />
                                            )}
                                        </div>
                                    </div>
                                )}

                                <div className="overflow-y-auto flex-grow custom-scrollbar p-2">
                                    {allowCustomValue && trimmedSearch && !hasExactMatch && (
                                        <div className="mb-1.5 pb-1.5 border-b border-slate-100">
                                            <button
                                                type="button"
                                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleSelect(trimmedSearch); }}
                                                className="w-full px-4 py-2.5 rounded-xl text-left text-sm sm:text-[13px] leading-tight cursor-pointer flex items-center justify-between gap-2 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 font-bold transition-all"
                                            >
                                                <span className="flex items-center gap-2 min-w-0">
                                                    <Plus className="w-4 h-4 shrink-0 text-indigo-600" />
                                                    <span className="truncate">Use &ldquo;{trimmedSearch}&rdquo;</span>
                                                </span>
                                                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-indigo-600 border border-indigo-200 shrink-0">
                                                    Custom
                                                </span>
                                            </button>
                                        </div>
                                    )}

                                    {filteredOptions.length > 0 ? (
                                        <div className="space-y-1">
                                            {filteredOptions.map((option) => (
                                                <button
                                                    type="button"
                                                    key={option.value}
                                                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleSelect(option.value); }}
                                                    className={`w-full px-4 py-2.5 rounded-xl text-left text-sm sm:text-[13px] leading-tight cursor-pointer flex items-center justify-between transition-all ${
                                                        value === option.value
                                                            ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-200'
                                                            : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 font-medium'
                                                    }`}
                                                >
                                                    <span className="pr-4">{option.label}</span>
                                                    {value === option.value && <Check className="w-5 h-5 sm:w-4 sm:h-4 shrink-0" />}
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="py-12 flex flex-col items-center justify-center text-center">
                                            <div className="w-14 h-14 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center mb-3">
                                                <Search className="w-6 h-6 text-slate-300" />
                                            </div>
                                            <p className="text-sm text-slate-600 font-bold">No results found</p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                {allowCustomValue && trimmedSearch
                                                    ? 'Click the custom option above to use your typed entry'
                                                    : 'Try a different search term'}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </m.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </div>
    );
}
