import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { colors, gradients, shadows, officer, EyeIcon, FolderIcon, ClockIcon, SearchLensIcon, CheckCircleIcon } from '../../theme';
import { useLanguage } from '../../LanguageContext';
import { fetchWithAuth } from '../../utils/api';

/* ─── Skeleton Loader ─────────────────────────────────────────────────────── */
const SkeletonPulse = ({ width = '100%', height = '24px', borderRadius = '6px', style = {} }) => (
    <div
        className="skeleton-pulse"
        style={{
            width, height, borderRadius,
            background: 'linear-gradient(90deg, rgba(212,175,55,0.04) 0%, rgba(212,175,55,0.08) 50%, rgba(212,175,55,0.04) 100%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.8s ease-in-out infinite',
            ...style,
        }}
    />
);

const SkeletonStatCard = ({ delay = 0 }) => (
    <div className="stat-card animate-slide-up" style={{ opacity: 0, animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}>
        <div className="flex items-center justify-between">
            <div>
                <SkeletonPulse width="90px" height="11px" style={{ marginBottom: '10px' }} />
                <SkeletonPulse width="48px" height="32px" />
            </div>
            <SkeletonPulse width="44px" height="44px" borderRadius="8px" />
        </div>
    </div>
);

const SkeletonTableRow = ({ delay = 0 }) => (
    <tr style={{ borderBottom: `1px solid ${colors.tableBorder}`, opacity: 0, animation: `staggerFadeIn 0.4s ease-out ${delay}ms forwards` }}>
        <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
            <SkeletonPulse width="100px" height="14px" style={{ marginBottom: '6px' }} />
            <SkeletonPulse width="120px" height="11px" />
        </td>
        <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
            <SkeletonPulse width="130px" height="14px" />
        </td>
        <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
            <SkeletonPulse width="100px" height="14px" />
        </td>
        <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
            <SkeletonPulse width="70px" height="22px" borderRadius="12px" />
        </td>
        <td className="px-5 py-4 text-center">
            <SkeletonPulse width="32px" height="32px" borderRadius="8px" style={{ margin: '0 auto' }} />
        </td>
    </tr>
);

/* ─── Stat Card ───────────────────────────────────────────────────────────── */
const StatCard = ({ stat, delay, label }) => {
    const [hovered, setHovered] = useState(false);
    const IconComp = stat.Icon;

    return (
        <div
            className="stat-card animate-slide-up"
            style={{ opacity: 0, animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-[11px] font-medium tracking-wide uppercase mb-1.5" style={{ color: colors.textSub }}>{label}</p>
                    <p className="text-3xl font-extrabold text-white">{stat.value}</p>
                </div>
                <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center transition-all duration-300"
                    style={{
                        backgroundColor: hovered ? 'rgba(212, 175, 55, 0.12)' : `${stat.color}10`,
                        boxShadow: hovered ? '0 0 14px rgba(212, 175, 55, 0.25)' : 'none',
                    }}
                >
                    <IconComp size={22} color={hovered ? colors.gold : stat.color} />
                </div>
            </div>
        </div>
    );
};

/* ─── Status Badge Helper ────────────────────────────────────────────────── */
const statusDisplayMap = {
    pending: { label: 'Pending', bg: 'rgba(212, 175, 55, 0.12)', color: '#D4AF37', border: 'rgba(212, 175, 55, 0.3)' },
    under_investigation: { label: 'Active', bg: 'rgba(76, 175, 80, 0.12)', color: '#4CAF50', border: 'rgba(76, 175, 80, 0.3)' },
    resolved: { label: 'Resolved', bg: 'rgba(156, 163, 175, 0.10)', color: '#9CA3AF', border: 'rgba(156, 163, 175, 0.2)' },
    closed: { label: 'Closed', bg: 'rgba(96, 165, 250, 0.10)', color: '#60A5FA', border: 'rgba(96, 165, 250, 0.2)' },
};

const StatusBadge = ({ status }) => {
    const s = statusDisplayMap[status] || statusDisplayMap['pending'];
    return (
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
            {s.label}
        </span>
    );
};

/* ─── Category Display Map ───────────────────────────────────────────────── */
const categoryDisplayMap = {
    theft: 'Theft / Robbery',
    assault: 'Assault / Violence',
    fraud: 'Fraud / Scam',
    cybercrime: 'Cybercrime',
    harassment: 'Harassment',
    robbery: 'Robbery',
    murder: 'Murder',
    kidnapping: 'Kidnapping',
    domestic_violence: 'Domestic Violence',
    other: 'Other',
};

/* ─── Dashboard Home ──────────────────────────────────────────────────────── */
const DashboardHome = () => {
    const navigate = useNavigate();
    const { t, fontFamily, fontSize } = useLanguage();

    const [currentUser, setCurrentUser] = useState(() => {
        try {
            const stored = localStorage.getItem('sach_user');
            return stored ? JSON.parse(stored) : null;
        } catch {
            return null;
        }
    });

    // Live data state
    const [dashboardStats, setDashboardStats] = useState(null);
    const [recentCases, setRecentCases] = useState([]);
    const [assignedCount, setAssignedCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch dashboard data
    useEffect(() => {
        const loadDashboard = async () => {
            setLoading(true);
            setError(null);
            try {
                // Fire all requests in parallel for speed
                const [statsRes, recentRes, assignedRes] = await Promise.all([
                    fetchWithAuth('/api/v1/admin/dashboard'),
                    fetchWithAuth('/api/v1/admin/firs?page=1&page_size=5'),
                    currentUser?.id
                        ? fetchWithAuth(`/api/v1/admin/firs?assigned_officer_id=${currentUser.id}&page=1&page_size=1`)
                        : Promise.resolve(null),
                ]);

                if (statsRes.ok) {
                    const statsData = await statsRes.json();
                    setDashboardStats(statsData);
                }

                if (recentRes.ok) {
                    const recentData = await recentRes.json();
                    setRecentCases(recentData.items || []);
                }

                if (assignedRes && assignedRes.ok) {
                    const assignedData = await assignedRes.json();
                    setAssignedCount(assignedData.total || 0);
                }
            } catch (err) {
                console.error('Dashboard load error:', err);
                setError('Failed to load dashboard data');
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, [currentUser?.id]);

    const userDisplayName = currentUser ? `${currentUser.rank || ''} ${currentUser.full_name}`.trim() : officer.name;
    const userMonogram = currentUser && currentUser.full_name
        ? currentUser.full_name.split(' ').map(n => n[0]).join('').slice(0, 3).toUpperCase()
        : officer.monogram;
    const userLocation = currentUser && currentUser.district 
        ? `${currentUser.district}, ${currentUser.city || ''}`.replace(/,\s*$/, '') 
        : `${officer.district}, ${officer.city}`;
    const userBadge = currentUser ? currentUser.badge_number : officer.badge;
    const userRank = currentUser ? currentUser.rank : officer.rank;

    const stats = [
        { key: 'myAssignedCases', value: loading ? '—' : assignedCount, color: colors.gold, Icon: FolderIcon },
        { key: 'pending', value: loading ? '—' : (dashboardStats?.pending_firs ?? 0), color: colors.textSub, Icon: ClockIcon },
        { key: 'active', value: loading ? '—' : (dashboardStats?.under_investigation_firs ?? 0), color: colors.emerald, Icon: SearchLensIcon },
        { key: 'resolved', value: loading ? '—' : (dashboardStats?.resolved_firs ?? 0), color: colors.green, Icon: CheckCircleIcon },
    ];

    const tableHeaders = [t('firNo'), t('offenseCategory'), t('jurisdiction'), t('status'), t('actions')];

    return (
        <div style={{ minHeight: '100vh', backgroundColor: colors.bgDeep, fontFamily, fontSize }}>

            <div className="p-8 space-y-6">
                {/* Officer Profile Card */}
                <div
                    className="rounded-xl p-6 flex items-center justify-between animate-slide-up"
                    style={{ background: gradients.profileBg, border: `1px solid ${colors.divider}` }}
                >
                    <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-black" style={{ background: gradients.goldChip, color: colors.bgCard }}>
                            {userMonogram}
                        </div>
                        <div>
                            <h2 className="text-xl font-extrabold text-white">{userDisplayName}</h2>
                            <p className="text-sm" style={{ color: colors.textSub }}>{userRank} · {userLocation}</p>
                            <div className="flex items-center gap-3 mt-1">
                                <span className="text-xs px-2.5 py-0.5 rounded font-semibold" style={{ background: 'rgba(212, 175, 55, 0.12)', color: colors.gold }}>{t('badge')}: {userBadge}</span>
                                <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: colors.emerald }}>
                                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: colors.emerald }} />{t('active')}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        id="btn-file-new-fir"
                        onClick={() => navigate('/dashboard/file-fir')}
                        className="px-5 py-2.5 rounded-lg text-sm font-bold text-white flex items-center gap-2 transition-all duration-300 cursor-pointer"
                        style={{ background: gradients.greenBtn, boxShadow: shadows.greenBtn, border: 'none' }}
                        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = shadows.greenBtnHover; }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = shadows.greenBtn; }}
                    >
                        {t('fileNewFIR')}
                    </button>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-4 gap-4">
                    {loading ? (
                        [100, 200, 300, 400].map((delay, i) => <SkeletonStatCard key={i} delay={delay} />)
                    ) : (
                        stats.map((stat, i) => (
                            <StatCard key={stat.key} stat={stat} delay={(i + 1) * 100} label={t(stat.key)} />
                        ))
                    )}
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="rounded-lg p-4 flex items-center gap-3" style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.3)' }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                        <p className="text-sm" style={{ color: '#DC2626' }}>{error}</p>
                        <button onClick={() => window.location.reload()} className="ml-auto text-xs font-semibold px-3 py-1 rounded-lg cursor-pointer" style={{ background: 'rgba(220,38,38,0.12)', color: '#DC2626', border: '1px solid rgba(220,38,38,0.3)' }}>
                            Retry
                        </button>
                    </div>
                )}

                {/* Recent Cases */}
                <div className="animate-slide-up delay-500" style={{ opacity: 0, animationFillMode: 'forwards' }}>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-white">{t('myRecentCases')}</h3>
                        <button onClick={() => navigate('/dashboard/database')} className="text-sm font-semibold cursor-pointer bg-transparent border-none gold-hover" style={{ color: colors.gold }}>{t('viewAll')}</button>
                    </div>

                    <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${colors.divider}`, backgroundColor: colors.bgCard }}>
                        <table className="w-full border-collapse" style={{ tableLayout: 'fixed' }}>
                            <colgroup>
                                <col style={{ width: '22%' }} />
                                <col style={{ width: '24%' }} />
                                <col style={{ width: '20%' }} />
                                <col style={{ width: '16%' }} />
                                <col style={{ width: '18%' }} />
                            </colgroup>
                            <thead>
                                <tr style={{ borderBottom: `1.5px solid ${colors.tableBorder}`, backgroundColor: 'rgba(6, 14, 8, 0.9)' }}>
                                    {tableHeaders.map((h, i) => (
                                        <th
                                            key={h}
                                            className="text-left px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider"
                                            style={{
                                                color: colors.textSub,
                                                borderRight: i < 4 ? `1px solid ${colors.tableBorder}` : 'none',
                                                textAlign: i === 4 ? 'center' : 'left',
                                            }}
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    [600, 700, 800, 900, 1000].map((delay, i) => <SkeletonTableRow key={i} delay={delay} />)
                                ) : recentCases.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-5 py-12 text-center">
                                            <svg className="mx-auto mb-3" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                                            <p className="text-sm font-semibold" style={{ color: colors.textSub }}>No cases filed yet</p>
                                            <p className="text-xs mt-1" style={{ color: colors.textSub }}>Filed FIRs will appear here</p>
                                        </td>
                                    </tr>
                                ) : (
                                    recentCases.map((c, i) => (
                                        <tr
                                            key={c.id}
                                            id={`case-${c.tracking_number}`}
                                            className="transition-colors duration-200"
                                            style={{
                                                borderBottom: `1px solid ${colors.tableBorder}`,
                                                opacity: 0,
                                                animation: `staggerFadeIn 0.4s ease-out ${600 + i * 100}ms forwards`,
                                            }}
                                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(212, 175, 55, 0.03)'; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                        >
                                            <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
                                                <p className="font-bold text-white text-sm">{c.tracking_number}</p>
                                                <p className="text-[11px] mt-0.5" style={{ color: colors.textSub }}>{c.citizen_name || `Citizen #${c.citizen_id}`}</p>
                                            </td>
                                            <td className="px-5 py-4 text-sm" style={{ color: colors.textSub, borderRight: `1px solid ${colors.tableBorder}` }}>
                                                {categoryDisplayMap[c.category] || c.category}
                                            </td>
                                            <td className="px-5 py-4 text-sm" style={{ color: colors.textSub, borderRight: `1px solid ${colors.tableBorder}` }}>
                                                {c.incident_location || '—'}
                                            </td>
                                            <td className="px-5 py-4" style={{ borderRight: `1px solid ${colors.tableBorder}` }}>
                                                <StatusBadge status={c.status} />
                                            </td>
                                            <td className="px-5 py-4 text-center">
                                                <button className="btn-eye mx-auto" onClick={() => navigate(`/dashboard/fir/${c.id}`)}>
                                                    <EyeIcon size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardHome;
