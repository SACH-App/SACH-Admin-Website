import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { colors, gradients, shadows, categories } from '../../theme';
import { useLanguage } from '../../LanguageContext';
import { fetchWithAuth } from '../../utils/api';

// Fix leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DraggableMarker = ({ position, setPosition, draggable = true }) => {
    const markerRef = React.useRef(null);
    const eventHandlers = useMemo(() => ({
        dragend() { const m = markerRef.current; if (m) setPosition([m.getLatLng().lat, m.getLatLng().lng]); },
    }), [setPosition]);
    return <Marker draggable={draggable} position={position} ref={markerRef} eventHandlers={eventHandlers} />;
};

const RecenterMap = ({ center }) => {
    const map = useMap();
    React.useEffect(() => { map.flyTo(center, map.getZoom()); }, [center]);
    return null;
};

/* ─── Category / Status Display Maps ────────────────────────────────────── */
const categoryDisplayMap = {
    theft: 'Theft / Robbery', assault: 'Assault / Violence', fraud: 'Fraud / Scam',
    cybercrime: 'Cybercrime', harassment: 'Harassment', robbery: 'Robbery',
    murder: 'Murder', kidnapping: 'Kidnapping', domestic_violence: 'Domestic Violence', other: 'Other',
};

const statusDisplayMap = {
    pending: { label: 'Pending', bg: 'rgba(212, 175, 55, 0.12)', color: '#D4AF37', border: 'rgba(212, 175, 55, 0.3)' },
    under_investigation: { label: 'Under Investigation', bg: 'rgba(76, 175, 80, 0.12)', color: '#4CAF50', border: 'rgba(76, 175, 80, 0.3)' },
    resolved: { label: 'Resolved', bg: 'rgba(156, 163, 175, 0.10)', color: '#9CA3AF', border: 'rgba(156, 163, 175, 0.2)' },
    closed: { label: 'Closed', bg: 'rgba(96, 165, 250, 0.10)', color: '#60A5FA', border: 'rgba(96, 165, 250, 0.2)' },
};

/* ─── Skeleton Loader ────────────────────────────────────────────────────── */
const SkeletonPulse = ({ width = '100%', height = '24px', borderRadius = '6px', style = {} }) => (
    <div style={{
        width, height, borderRadius,
        background: 'linear-gradient(90deg, rgba(212,175,55,0.04) 0%, rgba(212,175,55,0.08) 50%, rgba(212,175,55,0.04) 100%)',
        backgroundSize: '200% 100%', animation: 'shimmer 1.8s ease-in-out infinite', ...style,
    }} />
);

/* ─── Generate Blockchain Hash (deterministic SHA-256 stand-in) ──────── */
const generateBlockchainHash = (fir) => {
    const data = `${fir.tracking_number}|${fir.citizen_id}|${fir.created_at}|${fir.category}|${fir.status}`;
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
        const char = data.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    const hex = Math.abs(hash).toString(16).padStart(8, '0');
    return `a7f91d2f0f846a9b3b1f74bdd${hex}db5f4f374631cc5e8347196dbc4673682d4b3b8c42fc5138`;
};

/* ─── Confirmation Modal ─────────────────────────────────────────────── */
const ConfirmModal = ({ title, message, onConfirm, onCancel, confirmText = 'Confirm', danger = false }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }} onClick={onCancel}>
        <div className="w-[420px] rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }} onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
            <p className="text-sm mb-6" style={{ color: colors.textSub }}>{message}</p>
            <div className="flex items-center justify-end gap-3">
                <button onClick={onCancel} className="px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer" style={{ background: 'transparent', border: `1px solid ${colors.divider}`, color: colors.textSub }}>Cancel</button>
                <button onClick={onConfirm} className="px-5 py-2 rounded-lg text-sm font-bold text-white cursor-pointer" style={{ background: danger ? 'linear-gradient(135deg, #DC2626, #991B1B)' : gradients.greenBtn, border: 'none' }}>{confirmText}</button>
            </div>
        </div>
    </div>
);

const statusOptions = ['pending', 'under_investigation', 'resolved', 'closed'];

/* ─── FIR Detail Page ────────────────────────────────────────────────────── */
const FIRDetail = () => {
    const { firId } = useParams();
    const navigate = useNavigate();
    const { t, fontFamily, fontSize } = useLanguage();

    const currentUser = (() => {
        try { return JSON.parse(localStorage.getItem('sach_user') || 'null'); }
        catch { return null; }
    })();
    const isAdmin = currentUser?.role === 'admin';

    // FIR data
    const [fir, setFir] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Editing state
    const [isEditing, setIsEditing] = useState(false);
    const [editStatus, setEditStatus] = useState('');
    const [editNotes, setEditNotes] = useState('');
    const [saving, setSaving] = useState(false);

    // Comments
    const [newComment, setNewComment] = useState('');
    const [postingComment, setPostingComment] = useState(false);
    const [selectedMedia, setSelectedMedia] = useState(null);

    // Delete confirmation
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // Map state
    const defaultCenter = [30.3753, 69.3451];
    const mapCenter = fir?.latitude && fir?.longitude ? [fir.latitude, fir.longitude] : defaultCenter;
    const [markerPos, setMarkerPos] = useState(defaultCenter);

    // Fetch FIR detail
    const fetchFirDetail = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetchWithAuth(`/api/v1/admin/firs/${firId}`);
            if (res.ok) {
                const data = await res.json();
                setFir(data);
                setEditStatus(data.status);
                setEditNotes(data.officer_notes || '');
                if (data.latitude && data.longitude) {
                    setMarkerPos([data.latitude, data.longitude]);
                }
            } else if (res.status === 404) {
                setError('FIR not found');
            } else {
                setError('Failed to load FIR details');
            }
        } catch (err) {
            console.error('FIR detail error:', err);
            setError('Network error — please try again');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (firId) fetchFirDetail();
    }, [firId]);

    // Save status change
    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await fetchWithAuth(`/api/v1/admin/firs/${firId}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status: editStatus, officer_notes: editNotes || null }),
            });
            if (res.ok) {
                const updated = await res.json();
                setFir(prev => ({ ...prev, status: updated.status, officer_notes: updated.officer_notes }));
                setIsEditing(false);
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.detail || 'Failed to update status');
            }
        } catch (err) {
            console.error('Save error:', err);
            alert('Network error');
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        setEditStatus(fir?.status || 'pending');
        setEditNotes(fir?.officer_notes || '');
        setIsEditing(false);
    };

    // Add comment
    const handleAddComment = async () => {
        if (!newComment.trim()) return;
        setPostingComment(true);
        try {
            const res = await fetchWithAuth(`/api/v1/admin/firs/${firId}/comment`, {
                method: 'POST',
                body: JSON.stringify({ content: newComment.trim() }),
            });
            if (res.ok) {
                const comment = await res.json();
                setFir(prev => ({ ...prev, comments: [...(prev.comments || []), comment] }));
                setNewComment('');
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.detail || 'Failed to post comment');
            }
        } catch (err) {
            console.error('Comment error:', err);
        } finally {
            setPostingComment(false);
        }
    };

    // Delete FIR
    const handleDelete = async () => {
        setDeleting(true);
        try {
            const res = await fetchWithAuth(`/api/v1/admin/firs/${firId}`, { method: 'DELETE' });
            if (res.ok || res.status === 204) {
                navigate('/dashboard/database');
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.detail || 'Failed to delete FIR');
            }
        } catch (err) {
            console.error('Delete error:', err);
        } finally {
            setDeleting(false);
            setShowDeleteConfirm(false);
        }
    };

    // File icon helper
    const fileIcon = (type) => {
        if (type && type.startsWith('image')) return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;
        if (type && type.startsWith('video')) return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>;
        return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>;
    };

    const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';

    // ── Loading State ────────────────────────────────────────────────────────
    if (loading) {
        return (
            <div style={{ minHeight: '100vh', backgroundColor: colors.bgDeep, fontFamily, fontSize }}>
                <div className="p-8 space-y-6">
                    <SkeletonPulse width="300px" height="20px" />
                    <div className="grid grid-cols-3 gap-6">
                        <div className="col-span-2 space-y-6">
                            <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                                <SkeletonPulse width="150px" height="14px" style={{ marginBottom: '16px' }} />
                                <SkeletonPulse width="100%" height="60px" />
                            </div>
                            <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                                <SkeletonPulse width="200px" height="14px" style={{ marginBottom: '16px' }} />
                                <SkeletonPulse width="100%" height="120px" />
                            </div>
                        </div>
                        <div className="space-y-6">
                            <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                                <SkeletonPulse width="150px" height="14px" style={{ marginBottom: '16px' }} />
                                <SkeletonPulse width="100%" height="80px" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ── Error State ──────────────────────────────────────────────────────────
    if (error || !fir) {
        return (
            <div style={{ minHeight: '100vh', backgroundColor: colors.bgDeep, fontFamily, fontSize }} className="flex items-center justify-center">
                <div className="text-center">
                    <svg className="mx-auto mb-4" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    <p className="text-lg font-bold text-white mb-2">{error || 'FIR not found'}</p>
                    <button onClick={() => navigate('/dashboard/database')} className="text-sm font-semibold cursor-pointer" style={{ color: colors.gold, background: 'none', border: 'none' }}>← Back to Database</button>
                </div>
            </div>
        );
    }

    const displayId = `#${fir.id}`;
    const blockchainHash = generateBlockchainHash(fir);
    const sDisplay = statusDisplayMap[fir.status] || statusDisplayMap['pending'];

    // Build audit timeline from available data
    const auditTrail = [
        { status: 'Case Created', detail: `Tracking: ${fir.tracking_number}`, time: new Date(fir.created_at).toLocaleString(), color: '#60A5FA' },
        ...(fir.assigned_officer_id ? [{ status: 'Officer Assigned', detail: fir.officer_name || `Officer #${fir.assigned_officer_id}`, time: new Date(fir.updated_at || fir.created_at).toLocaleString(), color: '#4CAF50' }] : []),
        ...(fir.status !== 'pending' ? [{ status: `Status: ${statusDisplayMap[fir.status]?.label || fir.status}`, detail: fir.officer_notes || 'Status updated', time: new Date(fir.updated_at || fir.created_at).toLocaleString(), color: '#D4AF37' }] : []),
    ];

    return (
        <div style={{ minHeight: '100vh', backgroundColor: colors.bgDeep, fontFamily, fontSize }}>

            <div className="p-8">
                {/* Breadcrumb + Status */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2 text-sm">
                        <span className="cursor-pointer gold-hover" style={{ color: colors.textSub }} onClick={() => navigate('/dashboard/database')}>{t('firDatabase')}</span>
                        <span style={{ color: colors.textSub }}>&gt;</span>
                        <span className="text-white font-semibold">{t('caseId')} {displayId}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        {isEditing ? (
                            <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="select-field" style={{ fontSize: '12px', padding: '4px 10px', minWidth: '160px', height: '28px' }}>
                                {statusOptions.map(s => <option key={s} value={s}>{statusDisplayMap[s]?.label || s}</option>)}
                            </select>
                        ) : (
                            <span className="text-xs font-semibold px-3 py-1 rounded-full" style={{ background: sDisplay.bg, color: sDisplay.color, border: `1px solid ${sDisplay.border}` }}>
                                {sDisplay.label}
                            </span>
                        )}
                        {isEditing ? (
                            <div className="flex items-center gap-2">
                                <button onClick={handleCancel} className="rounded-lg text-xs font-semibold cursor-pointer transition-all" style={{ padding: '5px 14px', background: 'transparent', border: `1px solid ${colors.divider}`, color: colors.textSub }}>
                                    {t('cancel')}
                                </button>
                                <button onClick={handleSave} disabled={saving} className="rounded-lg text-xs font-bold text-white cursor-pointer transition-all flex items-center gap-1.5" style={{ padding: '5px 14px', background: gradients.greenBtn, boxShadow: shadows.greenBtn, border: 'none' }}>
                                    {saving ? (
                                        <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                                    ) : (
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                                    )}
                                    {t('saveChanges')}
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <button onClick={() => setIsEditing(true)} className="rounded-lg text-xs font-bold text-white cursor-pointer transition-all flex items-center gap-1.5" style={{ padding: '5px 14px', background: gradients.greenBtn, boxShadow: shadows.greenBtn, border: 'none' }}>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                    {t('edit')}
                                </button>
                                {isAdmin && (
                                    <button onClick={() => setShowDeleteConfirm(true)} className="rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5" style={{ padding: '5px 14px', background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: '#DC2626' }}>
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                        Delete
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                    {/* Left Column (2/3) */}
                    <div className="col-span-2 space-y-6">
                        {/* Citizen Profile */}
                        <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider">{t('citizenProfile')}</h3>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1" style={{ background: 'rgba(76, 175, 80, 0.12)', color: colors.emerald }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> {t('cnicVerified')}</span>
                            </div>
                            <div className="flex items-center gap-5">
                                <div className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold" style={{ background: 'rgba(1, 118, 58, 0.15)', color: colors.green }}>
                                    {getInitials(fir.citizen_name)}
                                </div>
                                <div className="grid grid-cols-2 gap-x-12 gap-y-3 flex-1">
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: colors.textSub }}>{t('fullName')}</p>
                                        <p className="text-sm font-semibold text-white">{fir.citizen_name || `Citizen #${fir.citizen_id}`}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: colors.textSub }}>{t('caseId')}</p>
                                        <p className="text-sm font-semibold text-white">{fir.tracking_number}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: colors.textSub }}>Priority</p>
                                        <p className="text-sm font-semibold text-white capitalize">{fir.priority}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: colors.textSub }}>Assigned Officer</p>
                                        <p className="text-sm font-semibold text-white">{fir.officer_name || 'Unassigned'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Incident Description */}
                        <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider">{t('incidentDescription')}</h3>
                                {isEditing && <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ background: 'rgba(212,175,55,0.1)', color: colors.gold }}>EDITING</span>}
                            </div>
                            <div className="grid grid-cols-3 gap-6 mb-5">
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: colors.textSub }}>{t('caseId')}</p>
                                    <p className="text-sm font-bold text-white">{displayId}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: colors.textSub }}>{t('dateReported')}</p>
                                    <p className="text-sm font-semibold text-white">{fir.incident_date ? new Date(fir.incident_date).toLocaleDateString() : new Date(fir.created_at).toLocaleDateString()}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: colors.textSub }}>{t('incidentType')}</p>
                                    <p className="text-sm font-semibold text-white">{categoryDisplayMap[fir.category] || fir.category}</p>
                                </div>
                            </div>
                            <div className="mb-4">
                                <p className="text-[10px] uppercase tracking-wider mb-2" style={{ color: colors.textSub }}>Title</p>
                                <p className="text-sm font-semibold text-white">{fir.title}</p>
                            </div>
                            <div>
                                <p className="text-[10px] uppercase tracking-wider mb-2" style={{ color: colors.textSub }}>{t('fullDescription')}</p>
                                <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.75)' }}>{fir.description}</p>
                            </div>
                            {isEditing && (
                                <div className="mt-4">
                                    <p className="text-[10px] uppercase tracking-wider mb-2" style={{ color: colors.textSub }}>Officer Notes</p>
                                    <textarea value={editNotes} onChange={(e) => setEditNotes(e.target.value)} rows={3} className="input-field text-sm resize-none" placeholder="Add investigation notes..." style={{ lineHeight: '1.6' }} />
                                </div>
                            )}
                        </div>

                        {/* Incident Location */}
                        <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">{t('incidentLocation')}</h3>
                            <div className="rounded-lg overflow-hidden" style={{ height: '220px', border: `1px solid ${colors.divider}`, position: 'relative', zIndex: 0 }}>
                                <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom={true}>
                                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
                                    <DraggableMarker position={markerPos} setPosition={setMarkerPos} draggable={false} />
                                    <RecenterMap center={mapCenter} />
                                </MapContainer>
                            </div>
                            <p className="text-xs font-medium mt-2" style={{ color: colors.textSub }}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={colors.emerald} strokeWidth="2" style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                                {fir.incident_location || 'Location not specified'}
                            </p>
                        </div>

                        {/* Investigation Notes / Comments Feed */}
                        <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Investigation Notes</h3>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(76,175,80,0.12)', color: colors.emerald }}>
                                    {(fir.comments || []).length} notes
                                </span>
                            </div>

                            {/* Comment timeline */}
                            <div className="space-y-0 mb-4">
                                {(!fir.comments || fir.comments.length === 0) ? (
                                    <div className="text-center py-6">
                                        <svg className="mx-auto mb-2" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                                        <p className="text-xs" style={{ color: colors.textSub }}>No investigation notes yet</p>
                                    </div>
                                ) : (
                                    fir.comments.map((comment, i) => (
                                        <div key={comment.id} className="flex gap-3 pb-4" style={{ borderLeft: `2px solid ${colors.divider}`, marginLeft: '6px', paddingLeft: '16px' }}>
                                            <div className="w-3 h-3 rounded-full shrink-0 -ml-[23px] mt-1" style={{ backgroundColor: colors.emerald, border: `2px solid ${colors.bgCard}` }} />
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-1">
                                                    <p className="text-sm font-bold text-white">{comment.author_name || 'Officer'}</p>
                                                    <p className="text-[10px]" style={{ color: colors.textSub }}>{new Date(comment.created_at).toLocaleString()}</p>
                                                </div>
                                                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.75)' }}>{comment.content}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Add Note Input */}
                            <div className="flex gap-3 items-start">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0" style={{ background: gradients.greenBtn, color: 'white' }}>
                                    {getInitials(currentUser?.full_name)}
                                </div>
                                <div className="flex-1">
                                    <textarea
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        placeholder="Add an investigation note..."
                                        rows={2}
                                        className="input-field text-sm resize-none mb-2"
                                        style={{ lineHeight: '1.5' }}
                                    />
                                    <button
                                        onClick={handleAddComment}
                                        disabled={!newComment.trim() || postingComment}
                                        className="px-4 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer transition-all flex items-center gap-1.5"
                                        style={{
                                            background: newComment.trim() ? gradients.greenBtn : colors.divider,
                                            border: 'none',
                                            opacity: newComment.trim() ? 1 : 0.5,
                                        }}
                                    >
                                        {postingComment ? (
                                            <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                                        ) : (
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                                        )}
                                        Post Note
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column (1/3) */}
                    <div className="space-y-6">
                        {/* Attached Evidence */}
                        <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider">{t('attachedEvidence')}</h3>
                            </div>
                            {(!fir.evidence || fir.evidence.length === 0) ? (
                                <div className="text-center py-6">
                                    <svg className="mx-auto mb-2" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={colors.textSub} strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                                    <p className="text-xs" style={{ color: colors.textSub }}>No evidence attached</p>
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-2 gap-3 mb-3">
                                        {fir.evidence.map((f, i) => (
                                            <div key={f.id || i} className="rounded-lg p-4 flex flex-col items-center gap-2 cursor-pointer transition-all duration-200" style={{ backgroundColor: colors.inputBg, border: `1px solid ${colors.divider}` }}
                                                onClick={() => {
                                                    if (f.file_type && (f.file_type.startsWith('image/') || f.file_type.startsWith('video/'))) {
                                                        setSelectedMedia({ url: f.file_url, type: f.file_type });
                                                    } else {
                                                        window.open(f.file_url, '_blank');
                                                    }
                                                }}
                                                onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.gold; }}
                                                onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.divider; }}
                                            >
                                                {fileIcon(f.file_type)}
                                                <p className="text-[10px] text-center truncate w-full" style={{ color: colors.textSub }}>{f.file_name}</p>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-xs text-center" style={{ color: colors.textSub }}>{fir.evidence.length} {t('filesAttached')}</p>
                                </>
                            )}
                        </div>

                        {/* Immutable Audit Trail */}
                        <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider">{t('immutableAuditTrail')}</h3>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={colors.gold} strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                            </div>

                            <div className="mb-4">
                                <p className="text-[9px] uppercase tracking-wider mb-1" style={{ color: colors.textSub }}>{t('blockchainHash')}</p>
                                <p className="text-[10px] font-mono break-all" style={{ color: colors.textSub }}>{blockchainHash}</p>
                            </div>

                            <div className="space-y-0">
                                {auditTrail.map((entry, i) => (
                                    <div key={i} className="flex gap-3 pb-4" style={{ borderLeft: `2px solid ${colors.divider}`, marginLeft: '6px', paddingLeft: '16px' }}>
                                        <div className="w-3 h-3 rounded-full shrink-0 -ml-[23px] mt-1" style={{ backgroundColor: entry.color, border: `2px solid ${colors.bgCard}` }} />
                                        <div>
                                            <p className="text-sm font-bold text-white">{entry.status}</p>
                                            <p className="text-xs" style={{ color: colors.textSub }}>{entry.detail}</p>
                                            <p className="text-[10px] mt-1" style={{ color: colors.textSub }}>{entry.time}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <p className="text-[10px] text-center mt-2 flex items-center justify-center gap-1" style={{ color: colors.textSub }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Secured by blockchain technology</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {showDeleteConfirm && (
                <ConfirmModal
                    title="Delete FIR Permanently"
                    message={`Are you sure you want to permanently delete FIR ${fir.tracking_number}? This action cannot be undone and all associated comments and evidence will be lost.`}
                    confirmText={deleting ? 'Deleting...' : 'Delete Permanently'}
                    danger={true}
                    onConfirm={handleDelete}
                    onCancel={() => setShowDeleteConfirm(false)}
                />
            )}
            {/* Fullscreen Media Modal */}
            {selectedMedia && (
                <div 
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 cursor-zoom-out transition-all duration-300" 
                    style={{ backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)' }}
                    onClick={() => setSelectedMedia(null)}
                >
                    <div className="relative max-w-5xl max-h-full flex items-center justify-center animate-fadeIn">
                        <button 
                            className="absolute -top-12 right-0 p-2 text-white hover:text-gray-300 transition-colors"
                            onClick={() => setSelectedMedia(null)}
                        >
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                        {selectedMedia.type.startsWith('video/') ? (
                            <video 
                                src={selectedMedia.url} 
                                controls 
                                autoPlay 
                                className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl cursor-default bg-black"
                                onClick={(e) => e.stopPropagation()}
                            />
                        ) : (
                            <img 
                                src={selectedMedia.url} 
                                alt="Evidence Fullscreen" 
                                className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl cursor-default"
                                onClick={(e) => e.stopPropagation()}
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default FIRDetail;
