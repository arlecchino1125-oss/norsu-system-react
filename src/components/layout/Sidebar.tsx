import React from 'react';
import { LogOut, ChevronLeft, ChevronRight, Shield, type SidebarIconComponent } from '../icons/solarIcons';
import { Link } from 'react-router-dom';
import NorsuBrand from '../NorsuBrand';

interface NavItem {
  id: string;
  label: string;
  icon: SidebarIconComponent;
  shortcut?: string;
  /** Small pulsing dot after the label (e.g. pending items) */
  indicator?: boolean;
  /** Tailwind bg class for the indicator dot (default red) */
  indicatorColor?: string;
}

export interface NavSection {
  title?: string;
  withDivider?: boolean;
  items: NavItem[];
}

interface SidebarProps {
  sections: NavSection[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
  accent?: 'purple' | 'blue' | 'emerald';
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onOpenSettings?: () => void;
  /** Brand title shown when expanded (default "NORSU G CARE") */
  brandTitle?: string;
  /** CARE seal src; pass null for a placeholder slot (default "/carecenter.png") */
  brandCareSrc?: string | null;
  /** Stack the brand title below the logos (for long names) */
  brandStacked?: boolean;
  /** Full accent-style override (bypasses the `accent` preset) */
  accentStyle?: SidebarAccent;
  /** Render as a floating refractive sapphire liquid-glass dock (CARE Staff portal) */
  floatingGlass?: boolean;
}

export type SidebarAccent = {
  sidebar: string;
  activeBg: string;
  activeText: string;
  activeBarClass: string;
  sectionText: string;
  hoverBg: string;
  hoverText: string;
  brandAccent: 'purple' | 'blue' | 'emerald' | 'gold';
  pill: string;
  pillShadow: string;
};

const ACCENT_STYLES: Record<NonNullable<SidebarProps['accent']>, SidebarAccent> = {
  purple: {
    sidebar: 'bg-gradient-to-b from-[#07152b] via-[#0c2348] to-[#050e1d] border-r border-blue-500/15',
    activeBg: 'bg-gradient-to-r from-blue-500/20 to-sky-500/10 backdrop-blur-md',
    activeText: 'text-sky-200 font-semibold',
    activeBarClass: 'bg-gradient-to-b from-sky-400 to-blue-600',
    sectionText: 'text-sky-300/50',
    hoverBg: 'hover:bg-blue-500/10',
    hoverText: 'hover:text-sky-100',
    brandAccent: 'blue',
    pill: 'from-sky-400/70 to-blue-700/90 border-sky-300/25',
    pillShadow: '0 4px 0 rgba(29,78,216,0.5), 0 6px 12px rgba(29,78,216,0.35)',
  },
  blue: {
    sidebar: 'bg-gradient-to-b from-[#07152b] via-[#0c2348] to-[#050e1d] border-r border-blue-500/15',
    activeBg: 'bg-gradient-to-r from-blue-500/20 to-sky-500/10 backdrop-blur-md',
    activeText: 'text-sky-200 font-semibold',
    activeBarClass: 'bg-gradient-to-b from-sky-400 to-blue-600',
    sectionText: 'text-sky-300/50',
    hoverBg: 'hover:bg-blue-500/10',
    hoverText: 'hover:text-sky-100',
    brandAccent: 'blue',
    pill: 'from-sky-400/70 to-blue-700/90 border-sky-300/25',
    pillShadow: '0 4px 0 rgba(29,78,216,0.5), 0 6px 12px rgba(29,78,216,0.35)',
  },
  emerald: {
    sidebar: 'bg-[linear-gradient(180deg,#052e16_0%,#064e3b_50%,#065f46_100%)] border-r border-emerald-500/10',
    activeBg: 'bg-emerald-500/10 backdrop-blur-md',
    activeText: 'text-emerald-300 font-semibold',
    activeBarClass: 'bg-emerald-500',
    sectionText: 'text-emerald-400/40',
    hoverBg: 'hover:bg-white/5',
    hoverText: 'hover:text-emerald-100',
    brandAccent: 'emerald',
    pill: 'from-emerald-400/60 to-emerald-700/80 border-emerald-300/20',
    pillShadow: '0 4px 0 rgba(16,120,90,0.5), 0 6px 12px rgba(16,120,90,0.35)',
  },
};

export default function Sidebar({
  sections,
  activeTab,
  onTabChange,
  onLogout,
  accent = 'purple',
  isCollapsed,
  onToggleCollapse,
  brandTitle = 'NORSU G CARE',
  brandCareSrc = '/carecenter.png',
  brandStacked = false,
  accentStyle,
  floatingGlass = false,
}: SidebarProps) {
  const styles = accentStyle ?? ACCENT_STYLES[accent];

  // Split sections roughly in half so the toggle sits in the middle of nav
  const half = Math.ceil(sections.length / 2);
  const topSections = sections.slice(0, half);
  const bottomSections = sections.slice(half);

  const renderSection = (section: NavSection, sectionIndex: number, keyPrefix: string) => (
    <div
      key={section.title || `${keyPrefix}-${sectionIndex}`}
      className={section.withDivider ? 'pt-4 mt-4 border-t border-white/5' : ''}
    >
      {section.title && !isCollapsed && (
        <p className={`px-3 pb-2.5 text-[10px] font-bold uppercase tracking-[0.15em] ${styles.sectionText}`}>
          {section.title}
        </p>
      )}

      <div className="space-y-0.5">
        {section.items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              type="button"
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`group relative flex w-full items-center gap-3 ${floatingGlass ? 'rounded-2xl' : 'rounded-xl'} px-3 py-2.5 text-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/20 ${isActive
                ? floatingGlass
                  ? 'bg-white/14 text-white font-semibold border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_6px_16px_rgba(2,6,23,0.22)] backdrop-blur-md'
                  : `${styles.activeBg} ${styles.activeText} shadow-inner bg-opacity-100`
                : `${floatingGlass ? 'text-blue-100/80 hover:bg-white/8 hover:text-white' : `text-slate-400/80 ${styles.hoverBg} ${styles.hoverText}`} font-medium`
                } ${isCollapsed ? 'justify-center' : ''}`}
              title={isCollapsed ? item.label : undefined}
            >
              {isActive && (
                <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 rounded-r-full shadow-lg ${styles.activeBarClass}`} />
              )}
              <Icon size={18} className={`shrink-0 transition-transform duration-300 ${isActive ? 'scale-110 drop-shadow-md' : 'group-hover:scale-110'}`} />
              {!isCollapsed && (
                <>
                  <span className="flex-1 text-left tracking-wide">{item.label}</span>
                  {item.indicator && (
                    <span className={`h-2 w-2 shrink-0 rounded-full animate-pulse ${item.indicatorColor || 'bg-red-500'}`} />
                  )}
                  {item.shortcut && (
                    <kbd className={`hidden rounded border px-1.5 py-0.5 text-[10px] font-semibold transition-colors lg:inline-block ${isActive ? 'border-purple-400/30 text-purple-300/80' : 'border-white/10 text-slate-500/60'}`}>
                      {item.shortcut}
                    </kbd>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <aside
      className={`relative flex h-full flex-col ${floatingGlass ? 'care-glass-sapphire lg:rounded-[1.85rem]' : styles.sidebar} transition-all duration-300 ease-out z-20 shadow-2xl ${isCollapsed ? 'w-[4.5rem]' : 'w-64'}`}
    >
      {/* Subtle Background Glow */}
      <div className={`absolute top-0 left-0 w-full h-40 bg-gradient-to-b from-white/10 to-transparent pointer-events-none opacity-60 ${floatingGlass ? 'lg:rounded-t-[1.85rem]' : ''}`} />

      {/* Floating collapse toggle — right edge, vertically centered, 3D pill */}
      <button
        type="button"
        onClick={onToggleCollapse}
        title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        style={{
          boxShadow: styles.pillShadow,
        }}
        className={`absolute -right-[1.05rem] top-1/2 -translate-y-1/2 z-30 hidden lg:flex h-12 w-[1.8rem] items-center justify-center ${floatingGlass ? 'rounded-full' : 'rounded-lg'} bg-gradient-to-b ${styles.pill} border text-white transition-all hover:-translate-y-[calc(50%+2px)] hover:shadow-none active:translate-y-[calc(-50%+3px)] active:shadow-none`}
      >
        {isCollapsed ? <ChevronRight size={17} strokeWidth={2.5} /> : <ChevronLeft size={17} strokeWidth={2.5} />}
      </button>

      {/* Logo Area */}
      <div className="flex items-center justify-center border-b border-white/5 px-4 py-4 relative z-10">
        {isCollapsed ? (
          <div className="h-12 w-12 shrink-0 rounded-full overflow-hidden ring-2 ring-purple-200/30 shadow-md bg-white">
            <img
              src="/norsu.png"
              alt="NORSU-G Seal"
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <NorsuBrand
            title={brandTitle}
            careSrc={brandCareSrc}
            stacked={brandStacked}
            accent={styles.brandAccent}
            size="sm"
            className={brandStacked ? 'w-full' : 'min-w-0 scale-95 origin-left'}
          />
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 relative z-10 student-portal-scroll">
        {topSections.map((section, i) => renderSection(section, i, 'top'))}

        {bottomSections.map((section, i) => renderSection(section, i, 'bot'))}
      </nav>

      {/* Footer Actions */}
      <div className={`border-t border-white/10 p-3 space-y-1 relative z-10 bg-[#060A10]/35 backdrop-blur-md ${floatingGlass ? 'lg:rounded-b-[1.85rem]' : ''}`}>
        <Link
          to="/privacy-policy"
          className={`flex w-full items-center gap-3 ${floatingGlass ? 'rounded-2xl' : 'rounded-xl'} px-3 py-2 text-sm font-medium ${floatingGlass ? 'text-blue-100/80 hover:bg-white/10 hover:text-white' : 'text-slate-400/80 hover:bg-white/5 hover:text-slate-200'} transition-all focus:outline-none ${isCollapsed ? 'justify-center' : ''}`}
          title={isCollapsed ? 'Privacy Policy' : undefined}
        >
          <Shield size={18} className="shrink-0 group-hover:scale-110 transition-transform" />
          {!isCollapsed && <span className="tracking-wide">Privacy Policy</span>}
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className={`flex w-full items-center gap-3 ${floatingGlass ? 'rounded-2xl' : 'rounded-xl'} px-3 py-2.5 text-sm font-medium text-rose-300/85 transition-all hover:bg-rose-500/15 hover:text-rose-200 focus:outline-none ${isCollapsed ? 'justify-center' : ''}`}
          title={isCollapsed ? 'Logout' : undefined}
        >
          <LogOut size={18} className="shrink-0 group-hover:scale-110 transition-transform" />
          {!isCollapsed && <span className="tracking-wide">Sign out securely</span>}
        </button>
      </div>
    </aside>
  );
}
