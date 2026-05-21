import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { colors, gradients, shadows, EyeIcon, FolderIcon, ClockIcon, SearchLensIcon, CheckCircleIcon } from '../../theme';
import { useLanguage } from '../../LanguageContext';
import { fetchWithAuth } from '../../utils/api';

/* ─── Backend Enum Mappings ──────────────────────────────────────────────── */
const statusDisplayMap = {
    pending: { label: 'Pending', bg: 'rgba(212, 175, 55, 0.12)', color: '#D4AF37', border: 'rgba(212, 175, 55, 0.3)' },
    under_investigation: { label: 'Active', bg: 'rgba(76, 175, 80, 0.12)', color: '#4CAF50', border: 'rgba(76, 175, 80, 0.3)' },
    resolved: { label: 'Resolved', bg: 'rgba(156, 163, 175, 0.10)', color: '#9CA3AF', border: 'rgba(156, 163, 175, 0.2)' },
    closed: { label: 'Closed', bg: 'rgba(96, 165, 250, 0.10)', color: '#60A5FA', border: 'rgba(96, 165, 250, 0.2)' },
};

const categoryDisplayMap = {
    theft: 'Theft / Robbery', assault: 'Assault / Violence', fraud: 'Fraud / Scam',
    cybercrime: 'Cybercrime', harassment: 'Harassment', robbery: 'Robbery',
    murder: 'Murder', kidnapping: 'Kidnapping', domestic_violence: 'Domestic Violence', other: 'Other',
};

const statusBadge = (status) => {
    const s = statusDisplayMap[status] || statusDisplayMap['pending'];
    return (
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
            {s.label}
        </span>
    );
};

/* ─── Skeleton Loaders ───────────────────────────────────────────────────── */
const SkeletonPulse = ({ width = '100%', height = '24px', borderRadius = '6px', style = {} }) => (
    <div style={{
        width, height, borderRadius,
        background: 'linear-gradient(90deg, rgba(212,175,55,0.04) 0%, rgba(212,175,55,0.08) 50%, rgba(212,175,55,0.04) 100%)',
        backgroundSize: '200% 100%', animation: 'shimmer 1.8s ease-in-out infinite', ...style,
    }} />
);

const SkeletonTableRow = () => (
    <tr style={{ borderBottom: `1px solid ${colors.tableBorder}` }}>
        <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
            <SkeletonPulse width="100px" height="14px" style={{ marginBottom: '6px' }} />
            <SkeletonPulse width="120px" height="11px" />
        </td>
        <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}><SkeletonPulse width="130px" height="14px" /></td>
        <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}><SkeletonPulse width="100px" height="14px" /></td>
        <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}><SkeletonPulse width="70px" height="22px" borderRadius="12px" /></td>
        <td className="px-5 py-4 text-center"><SkeletonPulse width="60px" height="32px" borderRadius="8px" style={{ margin: '0 auto' }} /></td>
    </tr>
);

/* ─── Assign Officer Modal ─────────────────────────────────────────────── */
const AssignModal = ({ firId, firTrackingNumber, currentOfficerName, onClose, onAssigned, t, isAdmin, userRankVal, getRankVal }) => {
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState(null);
    const [officers, setOfficers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [assigning, setAssigning] = useState(false);

    useEffect(() => {
        const fetchOfficers = async () => {
            setLoading(true);
            try {
                const res = await fetchWithAuth('/api/v1/admin/officers?page=1&page_size=100');
                if (res.ok) {
                    const data = await res.json();
                    setOfficers(data.items || []);
                }
            } catch (err) {
                console.error('Failed to load officers:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchOfficers();
    }, []);

    const filtered = officers.filter(o => {
        // Filter by rank: Only show lower ranking officers unless admin
        if (!isAdmin && getRankVal(o.rank) >= userRankVal) return false;

        if (!search) return true;
        const q = search.toLowerCase();
        return o.full_name.toLowerCase().includes(q) ||
               (o.badge_number || '').toLowerCase().includes(q) ||
               (o.station_name || '').toLowerCase().includes(q);
    });

    const handleAssign = async () => {
        if (selected === null) return;
        const officer = filtered[selected];
        setAssigning(true);
        try {
            const res = await fetchWithAuth(`/api/v1/admin/firs/${firId}/assign`, {
                method: 'PUT',
                body: JSON.stringify({ officer_id: officer.id }),
            });
            if (res.ok) {
                onAssigned && onAssigned();
                onClose();
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.detail || 'Failed to assign officer');
            }
        } catch (err) {
            console.error('Assign error:', err);
            alert('Network error — please try again');
        } finally {
            setAssigning(false);
        }
    };

    const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }} onClick={onClose}>
            <div className="w-[520px] rounded-xl overflow-hidden" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }} onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="p-5 flex items-center justify-between" style={{ borderBottom: `1px solid ${colors.divider}` }}>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(1, 118, 58, 0.12)' }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">{t('assignOfficer')}</h3>
                            <p className="text-xs" style={{ color: colors.textSub }}>{t('assignDesc')}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-all" style={{ color: colors.textSub, background: 'transparent', border: `1px solid ${colors.divider}` }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.gold; e.currentTarget.style.color = colors.gold; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.divider; e.currentTarget.style.color = colors.textSub; }}
                    >✕</button>
                </div>

                {/* FIR Info bar */}
                <div className="px-5 py-3 flex justify-between" style={{ borderBottom: `1px solid ${colors.divider}`, backgroundColor: 'rgba(6, 14, 8, 0.5)' }}>
                    <div>
                        <p className="text-[10px] uppercase tracking-wider" style={{ color: colors.textSub }}>{t('firNo')}</p>
                        <p className="text-sm font-bold text-white">{firTrackingNumber}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] uppercase tracking-wider" style={{ color: colors.textSub }}>{t('currentlyAssigned')}</p>
                        <p className="text-sm font-medium text-white">{currentOfficerName || t('noOfficerAssigned')}</p>
                    </div>
                </div>

                {/* Search */}
                <div className="px-5 py-3" style={{ borderBottom: `1px solid ${colors.divider}` }}>
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: colors.textSub }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        </span>
                        <input type="text" placeholder={t('searchOfficers')} value={search} onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 rounded-lg text-sm text-white outline-none"
                            style={{ backgroundColor: colors.inputBg, border: `1px solid ${colors.divider}` }}
                        />
                    </div>
                </div>

                {/* Officer List */}
                <div className="max-h-72 overflow-y-auto">
                    {loading ? (
                        <div className="p-8 text-center">
                            <SkeletonPulse width="200px" height="14px" style={{ margin: '0 auto 12px' }} />
                            <SkeletonPulse width="160px" height="12px" style={{ margin: '0 auto' }} />
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="p-8 text-center">
                            <p className="text-sm" style={{ color: colors.textSub }}>No officers found</p>
                        </div>
                    ) : (
                        filtered.map((o, i) => (
                            <div key={o.id}
                                className="px-5 py-3 flex items-center justify-between cursor-pointer transition-all duration-200"
                                style={{
                                    borderBottom: `1px solid ${colors.divider}`,
                                    backgroundColor: selected === i ? 'rgba(1, 118, 58, 0.08)' : 'transparent',
                                }}
                                onClick={() => o.is_active && setSelected(i)}
                                onMouseEnter={(e) => { if (o.is_active) e.currentTarget.style.backgroundColor = selected === i ? 'rgba(1, 118, 58, 0.08)' : 'rgba(212, 175, 55, 0.03)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = selected === i ? 'rgba(1, 118, 58, 0.08)' : 'transparent'; }}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: gradients.greenBtn, color: 'white' }}>
                                        {getInitials(o.full_name)}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white">{o.full_name}</p>
                                        <p className="text-[10px]" style={{ color: colors.textSub }}>{o.rank || 'Officer'} · {o.station_name || 'Unassigned'}</p>
                                        <p className="text-[10px]" style={{ color: colors.textSub }}>{o.badge_number || 'N/A'} · {o.district || o.city || ''}</p>
                                    </div>
                                </div>
                                <span className="flex items-center gap-1 text-[10px] font-semibold" style={{ color: o.is_active ? colors.emerald : '#EF4444' }}>
                                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: o.is_active ? colors.emerald : '#EF4444' }} />
                                    {o.is_active ? t('available') : t('unavailable')}
                                </span>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="px-5 py-4 flex items-center justify-end gap-3" style={{ borderTop: `1px solid ${colors.divider}` }}>
                    <button onClick={onClose} className="px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-all" style={{ color: colors.textSub, background: 'transparent', border: `1px solid ${colors.divider}` }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.gold; e.currentTarget.style.color = colors.gold; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.divider; e.currentTarget.style.color = colors.textSub; }}
                    >{t('close')}</button>
                    <button onClick={handleAssign} disabled={selected === null || assigning}
                        className="px-5 py-2 rounded-lg text-sm font-bold text-white cursor-pointer transition-all flex items-center gap-2"
                        style={{ background: selected !== null ? gradients.greenBtn : colors.divider, border: 'none', opacity: selected !== null ? 1 : 0.5 }}
                    >
                        {assigning ? (
                            <span className="flex items-center gap-2">
                                <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                                Assigning...
                            </span>
                        ) : (
                            <>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                                {t('assignOfficer')}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ─── FIR Database Page ───────────────────────────────────────────────────── */
const FIRDatabase = () => {
    const navigate = useNavigate();
    const { t, fontFamily } = useLanguage();

    // Current user for role checks
    const currentUser = (() => {
        try { return JSON.parse(localStorage.getItem('sach_user') || 'null'); }
        catch { return null; }
    })();
    const isAdmin = currentUser?.role === 'admin';

    // Rank Hierarchy Logic
    const getRankVal = (rankStr) => {
        if (!rankStr) return 0;
        const s = rankStr.toLowerCase();
        if (s.includes('igp') || s.includes('inspector general')) return 10;
        if (s.includes('dig') || s.includes('deputy inspector general')) return 9;
        if (s.includes('ssp') || s.includes('senior superintendent')) return 8;
        if (/\bdsp\b/.test(s) || s.includes('deputy superintendent')) return 6;
        if (/\basp\b/.test(s) || s.includes('assistant superintendent')) return 6;
        if (/\bsp\b/.test(s) || s.includes('superintendent')) return 7; // after DSP/ASP/SSP to not false match
        
        if (/\basi\b/.test(s) || /\bassistant[\s-]*sub[\s-]*inspector\b/.test(s)) return 3;
        if (/\bsi\b/.test(s) || /\bsub[\s-]*inspector\b/.test(s)) return 4;
        if (/\binspector\b/.test(s) || /\binsp\b/.test(s)) return 5; // after SI/ASI to not false match
        
        if (/\bhc\b/.test(s) || /\bhead[\s-]*constable\b/.test(s)) return 2;
        if (/\bconstable\b/.test(s)) return 1; // after head constable
        return 0;
    };
    const userRankVal = getRankVal(currentUser?.rank);
    const canAssign = isAdmin || userRankVal >= 3;

    // State
    const [firs, setFirs] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [loading, setLoading] = useState(true);
    const [assignModal, setAssignModal] = useState(null); // { firId, trackingNumber, officerName }
    const [dashStats, setDashStats] = useState(null);

    const PAGE_SIZE = 10;

    // Backend status & category enum values
    const statusOptions = ['All', 'pending', 'under_investigation', 'resolved', 'closed'];
    const categoryOptions = ['All', 'theft', 'assault', 'fraud', 'cybercrime', 'harassment', 'robbery', 'murder', 'kidnapping', 'domestic_violence', 'other'];

    // Fetch FIRs from API
    const fetchFirs = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: page.toString(), page_size: PAGE_SIZE.toString() });
            if (statusFilter !== 'All') params.set('status', statusFilter);
            if (categoryFilter !== 'All') params.set('category', categoryFilter);
            if (search.trim()) params.set('search', search.trim());

            const res = await fetchWithAuth(`/api/v1/admin/firs?${params.toString()}`);
            if (res.ok) {
                const data = await res.json();
                setFirs(data.items || []);
                setTotal(data.total || 0);
                setTotalPages(data.total_pages || 1);
            }
        } catch (err) {
            console.error('Failed to load FIRs:', err);
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter, categoryFilter, search]);

    // Fetch dashboard stats for top cards
    useEffect(() => {
        const loadStats = async () => {
            try {
                const res = await fetchWithAuth('/api/v1/admin/dashboard');
                if (res.ok) setDashStats(await res.json());
            } catch (err) { console.error('Stats error:', err); }
        };
        loadStats();
    }, []);

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => {
            setPage(1);
            fetchFirs();
        }, 400);
        return () => clearTimeout(timer);
    }, [search]);

    // Re-fetch when page or filters change (but not search — that's debounced above)
    useEffect(() => {
        fetchFirs();
    }, [page, statusFilter, categoryFilter]);

    const handleStatusChange = (val) => { setStatusFilter(val); setPage(1); };
    const handleCategoryChange = (val) => { setCategoryFilter(val); setPage(1); };

    const stats = [
        { label: 'totalFIRs', value: dashStats?.total_firs ?? '—', color: colors.gold, Icon: FolderIcon },
        { label: 'pendingNew', value: dashStats?.pending_firs ?? '—', color: colors.textSub, Icon: ClockIcon },
        { label: 'active', value: dashStats?.under_investigation_firs ?? '—', color: colors.emerald, Icon: SearchLensIcon },
        { label: 'resolved', value: dashStats?.resolved_firs ?? '—', color: colors.green, Icon: CheckCircleIcon },
    ];

    return (
        <div style={{ minHeight: '100vh', backgroundColor: colors.bgDeep, fontFamily }}>

            <div className="p-8 space-y-6">
                {/* Stat Cards */}
                <div className="grid grid-cols-4 gap-4">
                    {stats.map((stat) => {
                        const IconComp = stat.Icon;
                        return (
                            <div key={stat.label} className="stat-card">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-[11px] font-medium tracking-wide uppercase mb-1.5" style={{ color: colors.textSub }}>{t(stat.label)}</p>
                                        <p className="text-3xl font-extrabold text-white">{stat.value}</p>
                                    </div>
                                    <div className="w-11 h-11 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${stat.color}10` }}>
                                        <IconComp size={22} color={stat.color} />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Search + Filters */}
                <div className="rounded-xl p-4 flex items-center gap-4" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                    <div className="flex-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: colors.textSub }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        </span>
                        <input type="text" placeholder={t('searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm text-white outline-none"
                            style={{ backgroundColor: colors.inputBg, border: `1px solid ${colors.divider}` }}
                            onFocus={(e) => { e.target.style.borderColor = colors.green; }}
                            onBlur={(e) => { e.target.style.borderColor = colors.divider; }}
                        />
                    </div>
                    <div>
                        <p className="text-[10px] font-semibold uppercase mb-1" style={{ color: colors.textSub }}>{t('status')}</p>
                        <select value={statusFilter} onChange={(e) => handleStatusChange(e.target.value)} className="select-field text-sm py-2 px-3" style={{ minWidth: '140px' }}>
                            {statusOptions.map(s => <option key={s} value={s}>{s === 'All' ? 'All' : (statusDisplayMap[s]?.label || s)}</option>)}
                        </select>
                    </div>
                    <div>
                        <p className="text-[10px] font-semibold uppercase mb-1" style={{ color: colors.textSub }}>{t('category')}</p>
                        <select value={categoryFilter} onChange={(e) => handleCategoryChange(e.target.value)} className="select-field text-sm py-2 px-3" style={{ minWidth: '140px' }}>
                            {categoryOptions.map(c => <option key={c} value={c}>{c === 'All' ? 'All' : (categoryDisplayMap[c] || c)}</option>)}
                        </select>
                    </div>
                </div>

                {/* Results count + File button */}
                <div className="flex items-center justify-between">
                    <p className="text-sm" style={{ color: colors.textSub }}>{t('showing')} <strong className="text-white">{firs.length}</strong> {t('of')} {total} {t('records')}</p>
                    <button onClick={() => navigate('/dashboard/file-fir')}
                        className="px-5 py-2.5 rounded-lg text-sm font-bold text-white flex items-center gap-2 transition-all duration-300 cursor-pointer"
                        style={{ background: gradients.greenBtn, boxShadow: shadows.greenBtn, border: 'none' }}
                    >{t('fileNewFIR')}</button>
                </div>

                {/* Table */}
                <div>
                    <h3 className="text-lg font-bold text-white mb-4">{t('allFiledFIRs')}</h3>
                    <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${colors.divider}`, backgroundColor: colors.bgCard }}>
                        <table className="w-full border-collapse" style={{ tableLayout: 'fixed' }}>
                            <colgroup>
                                <col style={{ width: '20%' }} />
                                <col style={{ width: '20%' }} />
                                <col style={{ width: '22%' }} />
                                <col style={{ width: '14%' }} />
                                <col style={{ width: '24%' }} />
                            </colgroup>
                            <thead>
                                <tr style={{ borderBottom: `1.5px solid ${colors.tableBorder}`, backgroundColor: 'rgba(6, 14, 8, 0.9)' }}>
                                    {[t('firNo'), t('offenseCategory'), t('jurisdiction'), t('status'), t('actions')].map((h, i) => (
                                        <th key={h} className="text-left px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: colors.textSub, borderRight: i < 4 ? `1px solid ${colors.tableBorder}` : 'none', textAlign: i === 4 ? 'center' : 'left' }}>
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => <SkeletonTableRow key={i} />)
                                ) : firs.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-5 py-16 text-center">
                                            <svg className="mx-auto mb-3" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                                            <p className="text-sm font-semibold" style={{ color: colors.textSub }}>No FIRs found</p>
                                            <p className="text-xs mt-1" style={{ color: colors.textSub }}>Try adjusting your filters or search query</p>
                                        </td>
                                    </tr>
                                ) : (
                                    firs.map((c) => (
                                        <tr key={c.id} className="transition-colors duration-200" style={{ borderBottom: `1px solid ${colors.tableBorder}` }}
                                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(212, 175, 55, 0.03)'; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                        >
                                            <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
                                                <p className="font-bold text-white text-sm">{c.tracking_number}</p>
                                                <p className="text-[11px] mt-0.5" style={{ color: colors.textSub }}>ID: {c.id}</p>
                                            </td>
                                            <td className="px-5 py-4 text-sm" style={{ color: colors.textSub, borderRight: `1px solid ${colors.tableBorder}` }}>
                                                {categoryDisplayMap[c.category] || c.category}
                                            </td>
                                            <td className="px-5 py-4 text-sm" style={{ color: colors.textSub, borderRight: `1px solid ${colors.tableBorder}` }}>
                                                {c.incident_location || '—'}
                                            </td>
                                            <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
                                                {statusBadge(c.status)}
                                            </td>
                                            <td className="px-5 py-4 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {canAssign && (
                                                        <button className="btn-eye" title={t('assignOfficer')} onClick={() => setAssignModal({
                                                            firId: c.id,
                                                            trackingNumber: c.tracking_number,
                                                            officerName: c.officer_name || null,
                                                        })}>
                                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                                                        </button>
                                                    )}
                                                    <button className="btn-eye" title="View FIR" onClick={() => navigate(`/dashboard/fir/${c.id}`)}>
                                                        <EyeIcon size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-6">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                                style={{
                                    background: page === 1 ? 'transparent' : 'rgba(212,175,55,0.08)',
                                    border: `1px solid ${page === 1 ? colors.divider : 'rgba(212,175,55,0.3)'}`,
                                    color: page === 1 ? colors.textSub : colors.gold,
                                    opacity: page === 1 ? 0.5 : 1,
                                }}
                            >
                                ← Prev
                            </button>
                            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                                let pageNum;
                                if (totalPages <= 7) {
                                    pageNum = i + 1;
                                } else if (page <= 4) {
                                    pageNum = i + 1;
                                } else if (page >= totalPages - 3) {
                                    pageNum = totalPages - 6 + i;
                                } else {
                                    pageNum = page - 3 + i;
                                }
                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => setPage(pageNum)}
                                        className="w-8 h-8 rounded-lg text-xs font-bold cursor-pointer transition-all"
                                        style={{
                                            background: page === pageNum ? gradients.greenBtn : 'transparent',
                                            border: page === pageNum ? 'none' : `1px solid ${colors.divider}`,
                                            color: page === pageNum ? 'white' : colors.textSub,
                                            boxShadow: page === pageNum ? shadows.greenBtn : 'none',
                                        }}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                                style={{
                                    background: page === totalPages ? 'transparent' : 'rgba(212,175,55,0.08)',
                                    border: `1px solid ${page === totalPages ? colors.divider : 'rgba(212,175,55,0.3)'}`,
                                    color: page === totalPages ? colors.textSub : colors.gold,
                                    opacity: page === totalPages ? 0.5 : 1,
                                }}
                            >
                                Next →
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Assign Officer Modal */}
            {assignModal && (
                <AssignModal
                    firId={assignModal.firId}
                    firTrackingNumber={assignModal.trackingNumber}
                    currentOfficerName={assignModal.officerName}
                    onClose={() => setAssignModal(null)}
                    onAssigned={fetchFirs}
                    t={t}
                    isAdmin={isAdmin}
                    userRankVal={userRankVal}
                    getRankVal={getRankVal}
                />
            )}
        </div>
    );
};

export default FIRDatabase;
