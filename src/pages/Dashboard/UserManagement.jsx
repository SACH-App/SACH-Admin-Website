import React, { useState, useEffect, useCallback } from 'react';
import { colors, gradients, shadows, ranks, cities, cityDistricts, formatCnic, formatPhone, formatBadge, validators } from '../../theme';
import { useLanguage } from '../../LanguageContext';
import { fetchWithAuth } from '../../utils/api';

/* ─── Skeleton Loader ────────────────────────────────────────────────────── */
const SkeletonPulse = ({ width = '100%', height = '24px', borderRadius = '6px', style = {} }) => (
    <div style={{
        width, height, borderRadius,
        background: 'linear-gradient(90deg, rgba(212,175,55,0.04) 0%, rgba(212,175,55,0.08) 50%, rgba(212,175,55,0.04) 100%)',
        backgroundSize: '200% 100%', animation: 'shimmer 1.8s ease-in-out infinite', ...style,
    }} />
);

/* ─── Confirmation Modal ─────────────────────────────────────────────────── */
const ConfirmModal = ({ title, message, onConfirm, onCancel, confirmText = 'Confirm', danger = false, loading = false }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }} onClick={onCancel}>
        <div className="w-[420px] rounded-xl p-6 animate-scale-in" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }} onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
            <p className="text-sm mb-6" style={{ color: colors.textSub }}>{message}</p>
            <div className="flex items-center justify-end gap-3">
                <button onClick={onCancel} className="px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer" style={{ background: 'transparent', border: `1px solid ${colors.divider}`, color: colors.textSub }}>Cancel</button>
                <button onClick={onConfirm} disabled={loading} className="px-5 py-2 rounded-lg text-sm font-bold text-white cursor-pointer flex items-center gap-2" style={{ background: danger ? 'linear-gradient(135deg, #DC2626, #991B1B)' : gradients.greenBtn, border: 'none', opacity: loading ? 0.7 : 1 }}>
                    {loading && <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>}
                    {confirmText}
                </button>
            </div>
        </div>
    </div>
);

/* ─── Register Officer Modal ─────────────────────────────────────────────── */
const RegisterOfficerModal = ({ onClose, onCreated, t }) => {
    const [form, setForm] = useState({
        cnic: '', full_name: '', email: '', phone: '', badge_number: '',
        rank: '', password: '', city: '', district: '', station_name: '',
    });
    const [errors, setErrors] = useState({});
    const [creating, setCreating] = useState(false);
    const [apiError, setApiError] = useState('');

    const updateField = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
        setApiError('');
    };

    const validate = () => {
        const e = {};
        if (!validators.required(form.full_name)) e.full_name = 'Full name is required';
        else if (!validators.fullName(form.full_name)) e.full_name = 'Only letters, spaces, periods allowed (3-100 chars)';
        if (!validators.required(form.cnic)) e.cnic = 'CNIC is required';
        else if (!validators.cnic(form.cnic)) e.cnic = 'Format: XXXXX-XXXXXXX-X';
        if (!validators.required(form.email)) e.email = 'Email is required';
        else if (!validators.email(form.email)) e.email = 'Invalid email format';
        if (!validators.required(form.badge_number)) e.badge_number = 'Badge number is required';
        else if (!validators.badge(form.badge_number)) e.badge_number = 'Format: PK-XXXXX';
        if (!validators.required(form.rank)) e.rank = 'Rank is required';
        if (!validators.required(form.password)) e.password = 'Password is required';
        else if (!validators.password(form.password)) e.password = 'Minimum 8 characters';
        if (form.phone && !validators.phone(form.phone)) e.phone = 'Format: +92 3XXXXXXXXX';
        if (!validators.required(form.station_name)) e.station_name = 'Station name is required';
        if (!validators.required(form.city)) e.city = 'City is required';
        if (!validators.required(form.district)) e.district = 'District is required';
        return e;
    };

    const handleSubmit = async () => {
        const v = validate();
        setErrors(v);
        if (Object.keys(v).length > 0) return;

        setCreating(true);
        setApiError('');
        try {
            const res = await fetchWithAuth('/api/v1/admin/officers', {
                method: 'POST',
                body: JSON.stringify({
                    cnic: form.cnic,
                    full_name: form.full_name,
                    email: form.email,
                    phone: form.phone || null,
                    badge_number: form.badge_number,
                    rank: form.rank,
                    password: form.password,
                    station_id: null, // backend will resolve from station_name
                }),
            });
            if (res.ok) {
                onCreated && onCreated();
                onClose();
            } else {
                const err = await res.json().catch(() => ({}));
                setApiError(err.detail || 'Failed to create officer');
            }
        } catch (err) {
            console.error('Create officer error:', err);
            setApiError('Network error — please try again');
        } finally {
            setCreating(false);
        }
    };

    const ec = (field) => errors[field] ? 'input-error' : '';
    const errMsg = (field) => errors[field] ? <span className="field-error-msg">{errors[field]}</span> : null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }} onClick={onClose}>
            <div className="w-[600px] max-h-[90vh] rounded-xl overflow-hidden flex flex-col" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }} onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="p-5 flex items-center justify-between shrink-0" style={{ borderBottom: `1px solid ${colors.divider}` }}>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(1, 118, 58, 0.12)' }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Register New Officer</h3>
                            <p className="text-xs" style={{ color: colors.textSub }}>Create a new officer account with CNIC verification</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-all" style={{ color: colors.textSub, background: 'transparent', border: `1px solid ${colors.divider}` }}>✕</button>
                </div>

                {/* Form Body */}
                <div className="p-5 overflow-y-auto flex-1 space-y-4" autoComplete="off">
                    {apiError && (
                        <div className="rounded-lg p-3 flex items-center gap-2" style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.3)' }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                            <p className="text-xs" style={{ color: '#DC2626' }}>{apiError}</p>
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="field-label">Full Name <span className="required">*</span></label>
                            <input type="text" value={form.full_name} onChange={e => updateField('full_name', e.target.value)} placeholder="Muhammad Ahmed Khan" className={`input-field ${ec('full_name')}`} autoComplete="new-password" />
                            {errMsg('full_name')}
                        </div>
                        <div>
                            <label className="field-label">CNIC <span className="required">*</span></label>
                            <input type="text" value={form.cnic} onChange={e => updateField('cnic', formatCnic(e.target.value))} placeholder="42101-1234567-8" className={`input-field ${ec('cnic')}`} maxLength={15} autoComplete="new-password" />
                            {errMsg('cnic')}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="field-label">Email <span className="required">*</span></label>
                            <input type="email" value={form.email} onChange={e => updateField('email', e.target.value)} placeholder="officer@police.gov.pk" className={`input-field ${ec('email')}`} autoComplete="new-password" />
                            {errMsg('email')}
                        </div>
                        <div>
                            <label className="field-label">Phone</label>
                            <input type="tel" value={form.phone} onChange={e => updateField('phone', formatPhone(e.target.value))} placeholder="+92 3001234567" className={`input-field ${ec('phone')}`} maxLength={14} autoComplete="new-password" />
                            {errMsg('phone')}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="field-label">Badge Number <span className="required">*</span></label>
                            <input type="text" value={form.badge_number} onChange={e => updateField('badge_number', formatBadge(e.target.value))} placeholder="PK-12345" className={`input-field ${ec('badge_number')}`} maxLength={8} autoComplete="new-password" />
                            {errMsg('badge_number')}
                        </div>
                        <div>
                            <label className="field-label">Rank <span className="required">*</span></label>
                            <select value={form.rank} onChange={e => updateField('rank', e.target.value)} className={`select-field ${ec('rank')}`}>
                                <option value="">Select Rank</option>
                                {ranks.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                            {errMsg('rank')}
                        </div>
                    </div>
                    <div>
                        <label className="field-label">Password <span className="required">*</span></label>
                        <input type="password" value={form.password} onChange={e => updateField('password', e.target.value)} placeholder="Minimum 8 characters" className={`input-field ${ec('password')}`} autoComplete="new-password" />
                        {errMsg('password')}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="field-label">City <span className="required">*</span></label>
                            <select value={form.city} onChange={e => { updateField('city', e.target.value); updateField('district', ''); }} className={`select-field ${ec('city')}`}>
                                <option value="">Select City</option>
                                {cities.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            {errMsg('city')}
                        </div>
                        <div>
                            <label className="field-label">District <span className="required">*</span></label>
                            <select value={form.district} onChange={e => updateField('district', e.target.value)} className={`select-field ${ec('district')}`} disabled={!form.city}>
                                <option value="">{form.city ? 'Select District' : 'Select City First'}</option>
                                {form.city && (cityDistricts[form.city] || []).map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                            {errMsg('district')}
                        </div>
                    </div>
                    <div>
                        <label className="field-label">Police Station Name <span className="required">*</span></label>
                        <input type="text" value={form.station_name} onChange={e => updateField('station_name', e.target.value)} placeholder="Gulberg Police Station" className={`input-field ${ec('station_name')}`} autoComplete="new-password" />
                        {errMsg('station_name')}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-4 flex items-center justify-end gap-3 shrink-0" style={{ borderTop: `1px solid ${colors.divider}` }}>
                    <button onClick={onClose} className="px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer" style={{ background: 'transparent', border: `1px solid ${colors.divider}`, color: colors.textSub }}>Cancel</button>
                    <button onClick={handleSubmit} disabled={creating} className="px-5 py-2 rounded-lg text-sm font-bold text-white cursor-pointer flex items-center gap-2" style={{ background: gradients.greenBtn, border: 'none', boxShadow: shadows.greenBtn, opacity: creating ? 0.7 : 1 }}>
                        {creating && <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>}
                        Register Officer
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ─── User Management Page ────────────────────────────────────────────────── */
const UserManagement = () => {
    const { t, fontFamily, fontSize } = useLanguage();

    const [activeTab, setActiveTab] = useState('citizens');
    const [users, setUsers] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [showRegisterModal, setShowRegisterModal] = useState(false);
    const [deactivateConfirm, setDeactivateConfirm] = useState(null); // { userId, name }
    const [deactivating, setDeactivating] = useState(false);

    const PAGE_SIZE = 10;

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const role = activeTab === 'citizens' ? 'citizen' : 'officer';
            const params = new URLSearchParams({ page: page.toString(), page_size: PAGE_SIZE.toString(), role });
            if (search.trim()) params.set('search', search.trim());

            const res = await fetchWithAuth(`/api/v1/admin/users?${params.toString()}`);
            if (res.ok) {
                const data = await res.json();
                setUsers(data.items || []);
                setTotal(data.total || 0);
                setTotalPages(data.total_pages || 1);
            }
        } catch (err) {
            console.error('Failed to load users:', err);
        } finally {
            setLoading(false);
        }
    }, [activeTab, page, search]);

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => { setPage(1); fetchUsers(); }, 400);
        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => { fetchUsers(); }, [activeTab, page]);

    const handleTabChange = (tab) => { setActiveTab(tab); setPage(1); setSearch(''); };

    const handleDeactivate = async () => {
        if (!deactivateConfirm) return;
        setDeactivating(true);
        try {
            const res = await fetchWithAuth(`/api/v1/admin/users/${deactivateConfirm.userId}`, { method: 'DELETE' });
            if (res.ok) {
                fetchUsers();
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.detail || 'Failed to deactivate user');
            }
        } catch (err) {
            console.error('Deactivate error:', err);
        } finally {
            setDeactivating(false);
            setDeactivateConfirm(null);
        }
    };

    const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';

    const tabs = [
        { key: 'citizens', label: 'Citizens', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
        { key: 'officers', label: 'Officers', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> },
    ];

    return (
        <div style={{ minHeight: '100vh', backgroundColor: colors.bgDeep, fontFamily, fontSize }}>
            <div className="p-8 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-extrabold text-white">User Directory</h2>
                        <p className="text-sm mt-1" style={{ color: colors.textSub }}>Manage registered citizens and commissioned officers</p>
                    </div>
                    {activeTab === 'officers' && (
                        <button onClick={() => setShowRegisterModal(true)}
                            className="px-5 py-2.5 rounded-lg text-sm font-bold text-white flex items-center gap-2 transition-all duration-300 cursor-pointer"
                            style={{ background: gradients.greenBtn, boxShadow: shadows.greenBtn, border: 'none' }}
                            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = shadows.greenBtnHover; }}
                            onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = shadows.greenBtn; }}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            Register Officer
                        </button>
                    )}
                </div>

                {/* Tab Switcher */}
                <div className="flex items-center gap-2">
                    {tabs.map(tab => (
                        <button
                            key={tab.key}
                            onClick={() => handleTabChange(tab.key)}
                            className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-all duration-200 flex items-center gap-2"
                            style={{
                                background: activeTab === tab.key ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                                border: `1px solid ${activeTab === tab.key ? 'rgba(212, 175, 55, 0.3)' : colors.divider}`,
                                color: activeTab === tab.key ? colors.gold : colors.textSub,
                            }}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="rounded-xl p-4" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: colors.textSub }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        </span>
                        <input type="text" placeholder={`Search ${activeTab}...`} value={search} onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm text-white outline-none"
                            style={{ backgroundColor: colors.inputBg, border: `1px solid ${colors.divider}` }}
                            onFocus={(e) => { e.target.style.borderColor = colors.green; }}
                            onBlur={(e) => { e.target.style.borderColor = colors.divider; }}
                        />
                    </div>
                </div>

                {/* Results count */}
                <p className="text-sm" style={{ color: colors.textSub }}>Showing <strong className="text-white">{users.length}</strong> of {total} {activeTab}</p>

                {/* User Cards Grid */}
                <div className="grid grid-cols-2 gap-4">
                    {loading ? (
                        Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="rounded-xl p-5" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                                <div className="flex items-center gap-4">
                                    <SkeletonPulse width="48px" height="48px" borderRadius="50%" />
                                    <div className="flex-1">
                                        <SkeletonPulse width="140px" height="14px" style={{ marginBottom: '8px' }} />
                                        <SkeletonPulse width="100px" height="11px" style={{ marginBottom: '6px' }} />
                                        <SkeletonPulse width="80px" height="11px" />
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : users.length === 0 ? (
                        <div className="col-span-2 text-center py-16">
                            <svg className="mx-auto mb-3" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                            <p className="text-sm font-semibold" style={{ color: colors.textSub }}>No {activeTab} found</p>
                            <p className="text-xs mt-1" style={{ color: colors.textSub }}>Try adjusting your search query</p>
                        </div>
                    ) : (
                        users.map(user => (
                            <div key={user.id} className="rounded-xl p-5 transition-all duration-200" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}
                                onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(212,175,55,0.2)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.divider; }}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold shrink-0" style={{ background: user.role === 'officer' ? gradients.greenBtn : 'rgba(212,175,55,0.12)', color: user.role === 'officer' ? 'white' : colors.gold }}>
                                        {getInitials(user.full_name)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-0.5">
                                            <p className="text-sm font-bold text-white truncate">{user.full_name}</p>
                                            <span className="flex items-center gap-1 text-[10px] font-semibold shrink-0" style={{ color: user.is_active ? colors.emerald : '#EF4444' }}>
                                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: user.is_active ? colors.emerald : '#EF4444' }} />
                                                {user.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </div>
                                        <p className="text-[11px] truncate" style={{ color: colors.textSub }}>
                                            {user.cnic}
                                            {user.badge_number ? ` · ${user.badge_number}` : ''}
                                        </p>
                                        <p className="text-[11px] truncate" style={{ color: colors.textSub }}>
                                            {user.rank ? `${user.rank} · ` : ''}
                                            {user.station_name || user.district || user.email || ''}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        {user.is_active && (
                                            <button
                                                onClick={() => setDeactivateConfirm({ userId: user.id, name: user.full_name })}
                                                className="px-3 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-all"
                                                style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.3)', color: '#DC2626' }}
                                                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(220,38,38,0.15)'; }}
                                                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(220,38,38,0.08)'; }}
                                            >
                                                Deactivate
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-4">
                        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                            style={{ background: page === 1 ? 'transparent' : 'rgba(212,175,55,0.08)', border: `1px solid ${page === 1 ? colors.divider : 'rgba(212,175,55,0.3)'}`, color: page === 1 ? colors.textSub : colors.gold, opacity: page === 1 ? 0.5 : 1 }}
                        >← Prev</button>
                        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                            let pageNum;
                            if (totalPages <= 5) pageNum = i + 1;
                            else if (page <= 3) pageNum = i + 1;
                            else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                            else pageNum = page - 2 + i;
                            return (
                                <button key={pageNum} onClick={() => setPage(pageNum)}
                                    className="w-8 h-8 rounded-lg text-xs font-bold cursor-pointer transition-all"
                                    style={{ background: page === pageNum ? gradients.greenBtn : 'transparent', border: page === pageNum ? 'none' : `1px solid ${colors.divider}`, color: page === pageNum ? 'white' : colors.textSub, boxShadow: page === pageNum ? shadows.greenBtn : 'none' }}
                                >{pageNum}</button>
                            );
                        })}
                        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                            style={{ background: page === totalPages ? 'transparent' : 'rgba(212,175,55,0.08)', border: `1px solid ${page === totalPages ? colors.divider : 'rgba(212,175,55,0.3)'}`, color: page === totalPages ? colors.textSub : colors.gold, opacity: page === totalPages ? 0.5 : 1 }}
                        >Next →</button>
                    </div>
                )}
            </div>

            {/* Modals */}
            {showRegisterModal && <RegisterOfficerModal onClose={() => setShowRegisterModal(false)} onCreated={fetchUsers} t={t} />}
            {deactivateConfirm && (
                <ConfirmModal
                    title="Deactivate User"
                    message={`Are you sure you want to deactivate ${deactivateConfirm.name}? They will no longer be able to log in.`}
                    confirmText={deactivating ? 'Deactivating...' : 'Deactivate'}
                    danger={true}
                    loading={deactivating}
                    onConfirm={handleDeactivate}
                    onCancel={() => setDeactivateConfirm(null)}
                />
            )}
        </div>
    );
};

export default UserManagement;
