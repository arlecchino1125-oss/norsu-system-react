import React from 'react';
import { Icon, addIcon } from '@iconify/react';
import { SOLAR_GLYPHS, type SolarGlyphName } from './solarIconsData';

// Register bundled Solar glyphs offline with Iconify so string lookups ("solar:*") never require network calls
(Object.entries(SOLAR_GLYPHS) as Array<[SolarGlyphName, (typeof SOLAR_GLYPHS)[SolarGlyphName]]>).forEach(
    ([name, data]) => {
        addIcon(`solar:${name}`, data);
    }
);

export interface AppIconProps {
    size?: number | string;
    width?: number | string;
    height?: number | string;
    className?: string;
    strokeWidth?: number | string;
    fill?: string;
    color?: string;
    style?: React.CSSProperties;
    title?: string;
    'aria-hidden'?: boolean | 'true' | 'false';
    'aria-label'?: string;
}

export type SidebarIconComponent = React.ComponentType<{
    size?: number | string;
    className?: string;
}>;
export type AppIconComponent = React.FC<AppIconProps>;
export type LucideIcon = SidebarIconComponent;

export const SolarIcon: React.FC<AppIconProps & { icon: SolarGlyphName | `solar:${SolarGlyphName}` }> = ({
    icon,
    size = 24,
    width,
    height,
    className,
    color,
    style,
    title,
    'aria-hidden': ariaHidden,
    'aria-label': ariaLabel
}) => {
    const cleanKey = (icon.startsWith('solar:') ? icon.slice(6) : icon) as SolarGlyphName;
    const glyph = SOLAR_GLYPHS[cleanKey];
    const resolvedW = width ?? size;
    const resolvedH = height ?? size;

    return (
        <Icon
            icon={glyph || icon}
            width={resolvedW}
            height={resolvedH}
            color={color}
            className={className}
            style={style}
            aria-label={ariaLabel}
            aria-hidden={ariaLabel ? undefined : (ariaHidden ?? true)}
            {...(title ? ({ title } as Record<string, unknown>) : {})}
        />
    );
};

const createSolarIcon = (displayName: string, glyphName: SolarGlyphName): AppIconComponent => {
    const Component: React.FC<AppIconProps> = (props) => <SolarIcon {...props} icon={glyphName} />;
    Component.displayName = `Solar${displayName}`;
    return Component;
};

export const Activity = createSolarIcon('Activity', 'pulse-2-linear');
export const AlertCircle = createSolarIcon('AlertCircle', 'danger-circle-linear');
export const AlertTriangle = createSolarIcon('AlertTriangle', 'danger-triangle-linear');
export const Archive = createSolarIcon('Archive', 'archive-minimalistic-linear');
export const ArrowDown = createSolarIcon('ArrowDown', 'arrow-down-linear');
export const ArrowLeft = createSolarIcon('ArrowLeft', 'arrow-left-linear');
export const ArrowRightCircle = createSolarIcon('ArrowRightCircle', 'round-alt-arrow-right-linear');
export const ArrowRightLeft = createSolarIcon('ArrowRightLeft', 'transfer-horizontal-linear');
export const ArrowUp = createSolarIcon('ArrowUp', 'arrow-up-linear');
export const ArrowUpDown = createSolarIcon('ArrowUpDown', 'transfer-vertical-linear');
export const Award = createSolarIcon('Award', 'diploma-verified-linear');
export const BarChart2 = createSolarIcon('BarChart2', 'chart-2-linear');
export const Bell = createSolarIcon('Bell', 'bell-linear');
export const BookOpen = createSolarIcon('BookOpen', 'book-2-linear');
export const Calendar = createSolarIcon('Calendar', 'calendar-linear');
export const CalendarCheck = createSolarIcon('CalendarCheck', 'calendar-mark-linear');
export const CalendarDays = createSolarIcon('CalendarDays', 'calendar-date-linear');
export const Check = createSolarIcon('Check', 'unread-linear');
export const CheckCircle = createSolarIcon('CheckCircle', 'check-circle-linear');
export const CheckCircle2 = createSolarIcon('CheckCircle2', 'verified-check-linear');
export const ChevronDown = createSolarIcon('ChevronDown', 'alt-arrow-down-linear');
export const ChevronLeft = createSolarIcon('ChevronLeft', 'alt-arrow-left-linear');
export const ChevronRight = createSolarIcon('ChevronRight', 'alt-arrow-right-linear');
export const ChevronsLeft = createSolarIcon('ChevronsLeft', 'double-alt-arrow-left-linear');
export const ChevronsRight = createSolarIcon('ChevronsRight', 'double-alt-arrow-right-linear');
export const ChevronUp = createSolarIcon('ChevronUp', 'alt-arrow-up-linear');
export const ClipboardCheck = createSolarIcon('ClipboardCheck', 'clipboard-check-linear');
export const ClipboardList = createSolarIcon('ClipboardList', 'clipboard-list-linear');
export const Clock = createSolarIcon('Clock', 'clock-circle-linear');
export const Clock3 = createSolarIcon('Clock3', 'clock-circle-linear');
export const Copy = createSolarIcon('Copy', 'copy-linear');
export const Download = createSolarIcon('Download', 'download-minimalistic-linear');
export const Edit = createSolarIcon('Edit', 'pen-new-square-linear');
export const Eye = createSolarIcon('Eye', 'eye-linear');
export const EyeOff = createSolarIcon('EyeOff', 'eye-closed-linear');
export const FileArchive = createSolarIcon('FileArchive', 'file-zip-linear');
export const FileBarChart = createSolarIcon('FileBarChart', 'file-chart-linear');
export const FileQuestion = createSolarIcon('FileQuestion', 'file-question-mark-linear');
export const FileSpreadsheet = createSolarIcon('FileSpreadsheet', 'file-spreadsheet-linear');
export const FileText = createSolarIcon('FileText', 'document-text-linear');
export const Filter = createSolarIcon('Filter', 'filter-linear');
export const Flag = createSolarIcon('Flag', 'flag-linear');
export const GraduationCap = createSolarIcon('GraduationCap', 'square-academic-cap-linear');
export const HeartHandshake = createSolarIcon('HeartHandshake', 'hand-shake-linear');
export const HelpCircle = createSolarIcon('HelpCircle', 'question-circle-linear');
export const Home = createSolarIcon('Home', 'home-2-linear');
export const Inbox = createSolarIcon('Inbox', 'inbox-linear');
export const Info = createSolarIcon('Info', 'info-circle-linear');
export const Key = createSolarIcon('Key', 'key-minimalistic-square-linear');
export const LayoutDashboard = createSolarIcon('LayoutDashboard', 'widget-2-linear');
export const Link2 = createSolarIcon('Link2', 'link-minimalistic-2-linear');
export const List = createSolarIcon('List', 'list-linear');
export const ListChecks = createSolarIcon('ListChecks', 'checklist-minimalistic-linear');
export const Loader2 = createSolarIcon('Loader2', 'refresh-linear');
export const Lock = createSolarIcon('Lock', 'lock-password-linear');
export const LogOut = createSolarIcon('LogOut', 'logout-2-linear');
export const MapPin = createSolarIcon('MapPin', 'map-point-linear');
export const Menu = createSolarIcon('Menu', 'hamburger-menu-linear');
export const MessageCircle = createSolarIcon('MessageCircle', 'chat-round-line-linear');
export const MessageSquare = createSolarIcon('MessageSquare', 'chat-square-linear');
export const MessageSquareMore = createSolarIcon('MessageSquareMore', 'chat-square-check-linear');
export const Moon = createSolarIcon('Moon', 'moon-linear');
export const MoreHorizontal = createSolarIcon('MoreHorizontal', 'menu-dots-linear');
export const MoreVertical = createSolarIcon('MoreVertical', 'menu-dots-vertical-linear');
export const NotebookPen = createSolarIcon('NotebookPen', 'notebook-linear');
export const NotebookText = createSolarIcon('NotebookText', 'notes-linear');
export const Paperclip = createSolarIcon('Paperclip', 'paperclip-linear');
export const Pencil = createSolarIcon('Pencil', 'pen-2-linear');
export const PieChart = createSolarIcon('PieChart', 'pie-chart-2-linear');
export const Plus = createSolarIcon('Plus', 'add-linear');
export const Printer = createSolarIcon('Printer', 'printer-minimalistic-linear');
export const RefreshCw = createSolarIcon('RefreshCw', 'restart-linear');
export const Rocket = createSolarIcon('Rocket', 'square-top-down-linear');
export const RotateCcw = createSolarIcon('RotateCcw', 'undo-left-round-linear');
export const Search = createSolarIcon('Search', 'magnifer-linear');
export const Send = createSolarIcon('Send', 'plain-2-linear');
export const Settings = createSolarIcon('Settings', 'settings-linear');
export const Settings2 = createSolarIcon('Settings2', 'tuning-2-linear');
export const Shield = createSolarIcon('Shield', 'shield-check-linear');
export const Sparkles = createSolarIcon('Sparkles', 'tag-horizontal-linear');
export const Star: AppIconComponent = ({ fill, className, ...props }) => {
    const isFilled = (fill && fill !== 'none') || Boolean(className && /\bfill-(?!none\b)/.test(className));
    return <SolarIcon {...props} fill={fill} className={className} icon={isFilled ? 'star-bold' : 'star-linear'} />;
};
Star.displayName = 'SolarStar';
export const Sun = createSolarIcon('Sun', 'sun-2-linear');
export const Sunrise = createSolarIcon('Sunrise', 'sunrise-linear');
export const Trash2 = createSolarIcon('Trash2', 'trash-bin-minimalistic-linear');
export const TrendingUp = createSolarIcon('TrendingUp', 'graph-up-linear');
export const Undo2 = createSolarIcon('Undo2', 'undo-left-round-linear');
export const Upload = createSolarIcon('Upload', 'upload-minimalistic-linear');
export const UploadCloud = createSolarIcon('UploadCloud', 'cloud-upload-linear');
export const User = createSolarIcon('User', 'user-rounded-linear');
export const UserPlus = createSolarIcon('UserPlus', 'user-plus-rounded-linear');
export const UserRoundCheck = createSolarIcon('UserRoundCheck', 'user-check-rounded-linear');
export const Users = createSolarIcon('Users', 'users-group-rounded-linear');
export const Users2 = createSolarIcon('Users2', 'users-group-two-rounded-linear');
export const UserX = createSolarIcon('UserX', 'user-cross-rounded-linear');
export const X = createSolarIcon('X', 'close-linear');
export const XCircle = createSolarIcon('XCircle', 'close-circle-linear');
export const Zap = createSolarIcon('Zap', 'widget-add-linear');
