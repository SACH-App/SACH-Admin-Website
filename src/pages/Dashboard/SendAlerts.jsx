import React, { useState, useEffect } from 'react';
import { colors, gradients, shadows } from '../../theme';
import { useLanguage } from '../../LanguageContext';
import { fetchWithAuth } from '../../utils/api';

const typeColors = {
    'Emergency': { bg: 'rgba(220, 38, 38, 0.10)', color: '#EF4444', border: 'rgba(220, 38, 38, 0.3)' },
    'Advisory':  { bg: 'rgba(212, 175, 55, 0.10)', color: '#D4AF37', border: 'rgba(212, 175, 55, 0.3)' },
    'Notice':    { bg: 'rgba(96, 165, 250, 0.10)', color: '#60A5FA', border: 'rgba(96, 165, 250, 0.3)' },
    'Update':    { bg: 'rgba(76, 175, 80, 0.10)', color: '#4CAF50', border: 'rgba(76, 175, 80, 0.3)' },
};

const audiences = ['All Officers', 'District Officers', 'Citizens – City-wide', 'All Users', 'Specific User'];

const SendAlerts = () => {
    const { t, fontFamily, fontSize } = useLanguage();
    const [audience, setAudience] = useState('');
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [type, setType] = useState('Notice');
    const [cnic, setCnic] = useState('');
    
    const [alerts, setAlerts] = useState([]);
    const [sending, setSending] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAlerts = async () => {
            try {
                const res = await fetchWithAuth('/api/v1/admin/alerts?page=1&page_size=10');
                if (res.ok) {
                    const data = await res.json();
                    setAlerts(data.items || []);
                }
            } catch (err) {
                console.error('Failed to fetch alerts', err);
            } finally {
                setLoading(false);
            }
        };
        fetchAlerts();
    }, []);

    const handleSend = async () => {
        if (!audience || !subject || !body || sending) return;
        setSending(true);
        try {
            const payload = {
                target_audience: audience,
                subject: subject,
                message: body,
                type: type
            };
            if (audience === 'Specific User') {
                if (!/^\d{5}-\d{7}-\d{1}$/.test(cnic)) {
                    alert('CNIC must be in format XXXXX-XXXXXXX-X');
                    setSending(false);
                    return;
                }
                payload.cnic = cnic;
            }

            const res = await fetchWithAuth('/api/v1/admin/alerts', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.detail || 'Failed to send alert');
            }
            
            const newAlert = await res.json();
            setAlerts(prev => [newAlert, ...prev]);
            setSubject(''); setBody(''); setCnic('');
            // Optional: Show success toast
        } catch (err) {
            alert(err.message);
        } finally {
            setSending(false);
        }
    };

    return (
        <div style={{ minHeight: '100vh', backgroundColor: colors.bgDeep, fontFamily, fontSize }}>

            <div className="p-8">
                <div className="grid grid-cols-5 gap-6">
                    {/* Left: Compose Alert */}
                    <div className="col-span-3">
                        <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(1, 118, 58, 0.12)' }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth="2"><path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-white">{t('composeNewAlert')}</h3>
                                    <p className="text-xs" style={{ color: colors.textSub }}>{t('composeDesc')}</p>
                                </div>
                            </div>

                            <div className="space-y-5">
                                <div>
                                    <label className="field-label">{t('targetAudience')}</label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <select value={audience} onChange={(e) => setAudience(e.target.value)} className="select-field w-full">
                                            <option value="">{t('selectTargetAudience')}</option>
                                            {audiences.map(a => <option key={a} value={a}>{a}</option>)}
                                        </select>
                                        <select value={type} onChange={(e) => setType(e.target.value)} className="select-field w-full">
                                            {Object.keys(typeColors).map(tKey => <option key={tKey} value={tKey}>{tKey}</option>)}
                                        </select>
                                    </div>
                                    {audience === 'Specific User' && (
                                        <div className="mt-4">
                                            <label className="field-label">User CNIC</label>
                                            <input 
                                                type="text" 
                                                value={cnic} 
                                                onChange={(e) => {
                                                    let val = e.target.value.replace(/[^\d-]/g, '');
                                                    // Auto-format dashes if user is just typing numbers
                                                    if (!val.includes('-') && val.length > 5) {
                                                        if (val.length > 12) {
                                                            val = val.slice(0, 5) + '-' + val.slice(5, 12) + '-' + val.slice(12, 13);
                                                        } else {
                                                            val = val.slice(0, 5) + '-' + val.slice(5);
                                                        }
                                                    }
                                                    setCnic(val);
                                                }}
                                                placeholder="e.g., 42101-1234567-1" 
                                                maxLength="15"
                                                className="input-field w-full"
                                            />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="field-label">{t('alertSubject')}</label>
                                    <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t('enterAlertSubject')} className="input-field w-full" />
                                </div>
                                <div>
                                    <label className="field-label">{t('messageBody')}</label>
                                    <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('composeMessage')} rows={5} className="input-field w-full resize-none" />
                                    <p className="text-xs mt-1.5 text-right" style={{ color: colors.textSub }}>{body.length} / 500</p>
                                </div>
                                <button
                                    onClick={handleSend}
                                    disabled={sending}
                                    className={`w-full py-3 rounded-lg text-sm font-bold text-white flex items-center justify-center gap-2 transition-all duration-300 ${sending ? 'opacity-70' : 'cursor-pointer'}`}
                                    style={{ background: gradients.greenBtn, boxShadow: shadows.greenBtn, border: 'none' }}
                                    onMouseEnter={(e) => { if(!sending){ e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = shadows.greenBtnHover; } }}
                                    onMouseLeave={(e) => { if(!sending){ e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = shadows.greenBtn; } }}
                                >
                                    {sending ? (
                                        <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                                            {t('sendSecureAlert')}
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right: Recent Alerts */}
                    <div className="col-span-2">
                        <div className="rounded-xl p-6" style={{ backgroundColor: colors.bgCard, border: `1px solid ${colors.divider}` }}>
                            <div className="flex items-center justify-between mb-5">
                                <h3 className="text-lg font-bold text-white">{t('recentAlerts')}</h3>
                                <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: 'rgba(212, 175, 55, 0.10)', color: colors.gold }}>{alerts.length} {t('total')}</span>
                            </div>

                            <div className="space-y-0">
                                {loading ? (
                                    <div className="py-4 text-center text-sm" style={{ color: colors.textSub }}>Loading alerts...</div>
                                ) : alerts.length === 0 ? (
                                    <div className="py-8 text-center text-sm" style={{ color: colors.textSub }}>No recent alerts sent.</div>
                                ) : (
                                    alerts.map((alert, i) => {
                                        const tc = typeColors[alert.alert_type] || typeColors['Notice'];
                                        const timeStr = new Date(alert.created_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                                        return (
                                            <div key={alert.id || i} className="py-4 transition-colors duration-200" style={{ borderBottom: i < alerts.length - 1 ? `1px solid ${colors.divider}` : 'none' }}>
                                                <div className="flex items-start justify-between mb-1.5">
                                                    <h4 className="text-sm font-bold text-white leading-tight pr-3">{alert.title}</h4>
                                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0" style={{ background: tc.bg, color: tc.color, border: `1px solid ${tc.border}` }}>
                                                        {alert.alert_type}
                                                    </span>
                                                </div>
                                                <p className="text-xs leading-relaxed mb-2" style={{ color: colors.textSub }}>{alert.message}</p>
                                                <div className="flex items-center gap-3">
                                                    <span className="flex items-center gap-1 text-[10px]" style={{ color: colors.textSub }}>
                                                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tc.color }} />
                                                        {timeStr}
                                                    </span>
                                                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', color: colors.textSub }}>
                                                        {alert.target_audience}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            <button className="w-full text-center text-sm font-semibold mt-4 cursor-pointer bg-transparent border-none gold-hover" style={{ color: colors.gold }}>
                                {t('viewBroadcastHistory')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SendAlerts;
