import React, { useState, useEffect } from 'react';
import { colors, officer } from '../../theme';
import { useLanguage } from '../../LanguageContext';
import { fetchWithAuth } from '../../utils/api';

const Toggle = ({ enabled, onToggle }) => (
    <button
        onClick={onToggle}
        className="w-11 h-6 rounded-full relative transition-all duration-300 cursor-pointer border-none"
        style={{ backgroundColor: enabled ? colors.green : colors.divider }}
    >
        <div
            className="w-5 h-5 rounded-full absolute top-0.5 transition-all duration-300"
            style={{
                backgroundColor: 'white',
                left: enabled ? '22px' : '2px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
            }}
        />
    </button>
);

const Settings = () => {
    const { t, fontFamily, fontSize, toggleLang, isUrdu } = useLanguage();

    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordError, setPasswordError] = useState('');

    const handleChangePassword = async (current_password, new_password) => {
        try {
            const res = await fetchWithAuth('/api/v1/user/change-password', {
                method: 'PUT',
                body: JSON.stringify({ current_password, new_password })
            });
            if (res.ok) {
                setShowPasswordModal(false);
                alert("Password successfully changed!");
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.detail || 'Failed to change password');
            }
        } catch (err) {
            console.error('Password change error:', err);
            alert('Network error');
        }
    };

    // User profile state
    const [currentUser, setCurrentUser] = useState(null);
    const [editData, setEditData] = useState({ email: '', phone: '', full_name: '' });

    useEffect(() => {
        fetchWithAuth('/api/v1/admin/me')
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                if (data) {
                    setCurrentUser(data);
                    setEditData({ email: data.email || '', phone: data.phone || '', full_name: data.full_name || '' });
                }
            })
            .catch(console.error);
    }, []);

    // Save confirmation
    const [saved, setSaved] = useState(false);
    const [saving, setSaving] = useState(false);
    
    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await fetchWithAuth('/api/v1/admin/me', {
                method: 'PUT',
                body: JSON.stringify({
                    full_name: editData.full_name,
                    email: editData.email,
                    phone: editData.phone
                })
            });
            if (res.ok) {
                const updated = await res.json();
                setCurrentUser(updated);
                localStorage.setItem('sach_user', JSON.stringify(updated));
                setSaved(true);
                setTimeout(() => setSaved(false), 2500);
            }
        } catch (err) {
            console.error('Error saving profile:', err);
        } finally {
            setSaving(false);
        }
    };

    const PasswordModal = ({ onClose, onSave }) => {
        const [current, setCurrent] = useState('');
        const [newPass, setNewPass] = useState('');
        const [confirm, setConfirm] = useState('');
        const [error, setError] = useState('');

        const handleSave = () => {
            if (!current || !newPass || !confirm) {
                setError('All fields are required');
                return;
            }
            if (newPass !== confirm) {
                setError('New password and confirm password do not match');
                return;
            }
            onSave(current, newPass);
        };

        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }} onClick={onClose}>
                <div className="w-[420px] rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }} onClick={e => e.stopPropagation()}>
                    <h3 className="text-lg font-bold text-white mb-4">Change Password</h3>
                    {error && <p className="text-xs mb-3" style={{ color: '#DC2626' }}>{error}</p>}
                    
                    <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: colors.textSub }}>Current Password</p>
                    <input type="password" value={current} onChange={e => setCurrent(e.target.value)} className="w-full text-sm p-2 mb-3 rounded outline-none" style={{ backgroundColor: colors.inputBg, border: `1px solid ${colors.divider}`, color: 'white' }} />
                    
                    <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: colors.textSub }}>New Password</p>
                    <input type="password" value={newPass} onChange={e => setNewPass(e.target.value)} className="w-full text-sm p-2 mb-3 rounded outline-none" style={{ backgroundColor: colors.inputBg, border: `1px solid ${colors.divider}`, color: 'white' }} />

                    <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: colors.textSub }}>Confirm New Password</p>
                    <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full text-sm p-2 mb-4 rounded outline-none" style={{ backgroundColor: colors.inputBg, border: `1px solid ${colors.divider}`, color: 'white' }} />

                    <div className="flex items-center justify-end gap-3 mt-4">
                        <button onClick={onClose} className="px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer" style={{ background: 'transparent', border: `1px solid ${colors.divider}`, color: colors.textSub }}>Cancel</button>
                        <button onClick={handleSave} className="px-5 py-2 rounded-lg text-sm font-bold text-white cursor-pointer" style={{ background: `linear-gradient(135deg, ${colors.green}, ${colors.greenDark})`, border: 'none' }}>Update Password</button>
                    </div>
                </div>
            </div>
        );
    };

    const SectionCard = ({ icon, title, children, badge }) => (
        <div className="rounded-xl p-6 mb-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'rgba(1, 118, 58, 0.12)' }}>
                        {icon}
                    </div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">{title}</h3>
                </div>
                {badge && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(76, 175, 80, 0.12)', color: colors.emerald }}>{badge}</span>}
            </div>
            {children}
        </div>
    );

    const InfoRow = ({ label, value, editable, fieldKey }) => {
        const [isEditing, setIsEditing] = useState(false);
        return (
            <div className="flex items-center py-3" style={{ borderBottom: `1px solid ${colors.divider}` }}>
                <span className="w-40 text-sm" style={{ color: colors.textSub }}>{label}</span>
                {isEditing && editable ? (
                    <input
                        type="text"
                        value={editData[fieldKey]}
                        onChange={(e) => setEditData({ ...editData, [fieldKey]: e.target.value })}
                        className="flex-1 text-sm bg-transparent outline-none text-white"
                        style={{ borderBottom: `1px solid ${colors.gold}` }}
                        autoFocus
                    />
                ) : (
                    <span className="flex-1 text-sm font-medium text-white">{value}</span>
                )}
                {editable && (
                    <button onClick={() => setIsEditing(!isEditing)} className="text-xs font-semibold cursor-pointer bg-transparent border-none" style={{ color: colors.gold }}>
                        {isEditing ? 'Done' : t('edit')}
                    </button>
                )}
            </div>
        );
    };

    return (
        <div style={{ minHeight: '100vh', backgroundColor: colors.bgDeep, fontFamily, fontSize }}>

            <div className="p-8 max-w-3xl">
                {/* Officer Profile */}
                <SectionCard
                    icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}
                    title={t('officerProfile')}
                >
                    <div>
                        <InfoRow label={t('fullName')} value={currentUser?.full_name || officer.name} />
                        <InfoRow label={t('badgeNumber')} value={currentUser?.badge_number || officer.badge} />
                        <InfoRow label={t('rank')} value={currentUser?.rank || officer.rank} />
                        <InfoRow label={t('emailAddress')} value={editData.email || "ali.khan@punjabpolice.gov.pk"} editable fieldKey="email" />
                        <InfoRow label={t('phoneNumber')} value={editData.phone || "+92 300 1234567"} editable fieldKey="phone" />
                        <InfoRow label={t('dateOfJoining')} value={currentUser?.created_at ? new Date(currentUser.created_at).toLocaleDateString() : "March 15, 2018"} />
                    </div>
                </SectionCard>

                {/* Jurisdiction */}
                <SectionCard
                    icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>}
                    title={t('jurisdictionAssignment')}
                >
                    <div>
                        <InfoRow label={t('city')} value={currentUser?.city || officer.city} />
                        <InfoRow label={t('district')} value={currentUser?.district || officer.district} />
                        <InfoRow label={t('policeStation')} value={currentUser?.station_name || "Central Police Station"} />
                    </div>
                    <p className="text-xs mt-4" style={{ color: colors.textSub }}>{t('jurisdictionNote')}</p>
                </SectionCard>

                {/* Appearance & Language */}
                <SectionCard
                    icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>}
                    title={t('appearanceLanguage')}
                >
                    <div>
                        {/* Language toggle */}
                        <div className="flex items-center justify-between py-4">
                            <div className="flex-1 mr-4">
                                <p className="text-sm font-semibold text-white">{t('languageToggle')}</p>
                                <p className="text-xs mt-0.5" style={{ color: colors.textSub }}>{t('languageToggleDesc')}</p>
                            </div>
                            <button
                                onClick={toggleLang}
                                className="text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-all duration-200"
                                style={{ border: `1px solid ${isUrdu ? colors.gold : colors.divider}`, background: isUrdu ? 'rgba(212, 175, 55, 0.08)' : 'transparent', color: isUrdu ? colors.gold : colors.textSub }}
                            >
                                {isUrdu ? 'English' : 'اردو'}
                            </button>
                        </div>
                    </div>
                </SectionCard>

                {/* Security */}
                <SectionCard
                    icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}
                    title={t('security')}
                >
                    <div className="flex items-center justify-between py-3">
                        <div>
                            <p className="text-sm font-semibold text-white">{t('changePassword')}</p>
                            <p className="text-xs mt-0.5" style={{ color: colors.textSub }}>Update your account password</p>
                        </div>
                        <button 
                            onClick={() => setShowPasswordModal(true)}
                            className="text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-all duration-200" 
                            style={{ border: `1px solid ${colors.divider}`, background: 'transparent', color: colors.textSub }}
                            onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.gold; e.currentTarget.style.color = colors.gold; }}
                            onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.divider; e.currentTarget.style.color = colors.textSub; }}
                        >
                            {t('update')}
                        </button>
                    </div>
                </SectionCard>

                {/* Save Button */}
                <div className="flex items-center gap-4 mt-2 mb-12">
                    <button onClick={handleSave}
                        className="px-8 py-3 rounded-xl text-sm font-bold text-white cursor-pointer transition-all duration-300 flex items-center gap-2"
                        style={{ background: `linear-gradient(135deg, ${colors.green}, ${colors.greenDark})`, border: 'none', boxShadow: '0 6px 16px rgba(1, 118, 58, 0.35)' }}
                        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                        {saving ? 'Saving...' : t('saveChanges')}
                    </button>
                    {saved && (
                        <span className="text-sm font-semibold flex items-center gap-1.5 animate-fade-in" style={{ color: colors.emerald }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                            {t('changesSaved')}
                        </span>
                    )}
                </div>
            </div>

            {showPasswordModal && (
                <PasswordModal
                    onClose={() => setShowPasswordModal(false)}
                    onSave={handleChangePassword}
                />
            )}
        </div>
    );
};

export default Settings;
