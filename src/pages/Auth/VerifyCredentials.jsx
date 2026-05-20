import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cities, cityDistricts, colors, validators, formatCnic, formatBadge } from '../../theme';
import { API_URL } from '../../utils/api';

const VerifyCredentials = () => {
    const navigate = useNavigate();
    const [badge, setBadge] = useState('');
    const [cnic, setCnic] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [city, setCity] = useState('');
    const [district, setDistrict] = useState('');
    
    const [errors, setErrors] = useState({});
    const [generalError, setGeneralError] = useState('');
    const [shaking, setShaking] = useState(false);
    const [loading, setLoading] = useState(false);

    const validate = () => {
        const e = {};
        if (!validators.required(badge)) {
            e.badge = 'Badge/Service number is required';
        } else if (!validators.badge(badge)) {
            e.badge = 'Format must be PK-XXXXX (e.g. PK-12345)';
        }
        
        if (!validators.required(cnic)) {
            e.cnic = 'CNIC is required';
        } else if (!validators.cnic(cnic)) {
            e.cnic = 'Use format: XXXXX-XXXXXXX-X';
        }
        
        if (!validators.required(password)) e.password = 'Password is required';
        else if (password.length < 8) e.password = 'Password must be at least 8 characters';
        
        if (!validators.required(city)) e.city = 'City is required';
        if (!validators.required(district)) e.district = 'District is required';
        return e;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const v = validate();
        setErrors(v);
        setGeneralError('');

        if (Object.keys(v).length > 0) {
            setShaking(true);
            setTimeout(() => setShaking(false), 500);
            return;
        }

        setLoading(true);
        try {
            // 1. Submit login payload to backend
            const response = await fetch(`${API_URL}/api/v1/admin/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    cnic,
                    password,
                    badge_number: badge
                })
            });

            const data = await response.json();

            // 2. Intercept 403 Forbidden for pending review accounts
            if (response.status === 403) {
                navigate('/waiting-verification', { replace: true });
                return;
            }

            if (!response.ok) {
                throw new Error(data.detail || 'Incorrect credentials or unauthorized role.');
            }

            // 3. Save access and refresh tokens
            localStorage.setItem('sach_access_token', data.access_token);
            localStorage.setItem('sach_refresh_token', data.refresh_token);

            // 4. Fetch the officer profile using JWT access token
            const profileResponse = await fetch(`${API_URL}/api/v1/admin/me`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${data.access_token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!profileResponse.ok) {
                throw new Error('Failed to retrieve user profile.');
            }

            const profileData = await profileResponse.json();

            // 5. Store user details inside localStorage
            localStorage.setItem('sach_user', JSON.stringify(profileData));

            // 6. Navigate to dashboard
            navigate('/dashboard', { replace: true });

        } catch (err) {
            setGeneralError(err.message);
            setShaking(true);
            setTimeout(() => setShaking(false), 500);
        } finally {
            setLoading(false);
        }
    };

    const handleCnicChange = (val) => {
        setCnic(formatCnic(val));
        if (errors.cnic) setErrors(prev => ({ ...prev, cnic: undefined }));
    };

    const clearError = (field) => {
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
    };

    return (
        <form onSubmit={handleSubmit} className={`space-y-5 ${shaking ? 'shake' : ''}`} noValidate autoComplete="new-password">
            <div className="mb-6">
                <h2 className="text-2xl font-extrabold text-white mb-1 flex items-center gap-2">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> Verify Credentials
                </h2>
                <p className="text-text-sub text-sm">Enter your service details to securely access the SACH portal.</p>
            </div>

            {generalError && (
                <div className="p-3 bg-red-alert/15 border border-red-alert/30 text-red-alert rounded-xl text-sm font-semibold animate-fade-in flex items-start gap-2">
                    <svg className="shrink-0 mt-0.5" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                    <span>{generalError}</span>
                </div>
            )}

            <div>
                <label className="field-label">Official Badge/Service Number <span className="required">*</span></label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-sub">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M12 14v4M8 18h8"/></svg>
                    </span>
                    <input id="input-badge" type="text" value={badge} onChange={(e) => { setBadge(formatBadge(e.target.value)); clearError('badge'); }} placeholder="e.g. PK-12345" className={`input-field pl-11 ${errors.badge ? 'input-error' : ''}`} autoComplete="new-password" />
                </div>
                {errors.badge && <span className="field-error-msg">{errors.badge}</span>}
            </div>

            <div>
                <label className="field-label">CNIC <span className="text-text-sub text-xs font-normal">(National Identity Card)</span> <span className="required">*</span></label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-sub">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="6" y1="9" x2="18" y2="9"/></svg>
                    </span>
                    <input id="input-cnic" type="text" value={cnic} onChange={(e) => handleCnicChange(e.target.value)} placeholder="XXXXX-XXXXXXX-X" className={`input-field pl-11 ${errors.cnic ? 'input-error' : ''}`} maxLength={15} autoComplete="new-password" />
                </div>
                {errors.cnic && <span className="field-error-msg">{errors.cnic}</span>}
            </div>

            <div>
                <label className="field-label">Password <span className="required">*</span></label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-sub">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    </span>
                    <input id="input-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => { setPassword(e.target.value); clearError('password'); }} placeholder="Enter your password" className={`input-field pl-11 pr-11 ${errors.password ? 'input-error' : ''}`} autoComplete="new-password" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer bg-transparent border-none" style={{ color: colors.textSub }}>
                        {showPassword ? (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9a3 3 0 1 1 4.24 4.24m2.83-2.83A9.12 9.12 0 0 0 12 4c-7 0-11 8-11 8a18.5 18.5 0 0 0 2.16 3.19M15 15a3 3 0 1 1-4.24-4.24M18.41 18.41A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/></svg>
                        ) : (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        )}
                    </button>
                </div>
                {errors.password && <span className="field-error-msg">{errors.password}</span>}
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="field-label">City <span className="required">*</span></label>
                    <select id="select-city" value={city} onChange={(e) => { setCity(e.target.value); setDistrict(''); clearError('city'); }} className={`select-field ${errors.city ? 'input-error' : ''}`} autoComplete="new-password">
                        <option value="">Select City</option>
                        {cities.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {errors.city && <span className="field-error-msg">{errors.city}</span>}
                </div>
                <div>
                    <label className="field-label">District <span className="required">*</span></label>
                    <select id="select-district" value={district} onChange={(e) => { setDistrict(e.target.value); clearError('district'); }} className={`select-field ${errors.district ? 'input-error' : ''}`} disabled={!city} autoComplete="new-password">
                        <option value="">{city ? 'Select District' : 'Select City First'}</option>
                        {city && (cityDistricts[city] || []).map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    {errors.district && <span className="field-error-msg">{errors.district}</span>}
                </div>
            </div>

            <div className="info-box flex items-start gap-3 animate-slide-up delay-200" style={{ opacity: 1 }}>
                <span className="mt-0.5 shrink-0" style={{ color: colors.green }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                </span>
                <p className="text-text-sub text-xs leading-relaxed">Your credentials will be verified against the secure SACH database. This process may take 30-60 seconds.</p>
            </div>

            <button id="btn-verify" type="submit" disabled={loading} className="btn-primary flex items-center justify-center gap-3 text-base">
                {loading ? (
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                    <>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                        VERIFY & SETUP ACCOUNT
                    </>
                )}
            </button>

            <div className="text-center space-y-2 pt-2">
                <p className="text-text-sub text-sm">Need IT Support? <span className="text-white font-bold cursor-pointer gold-hover">Contact SACH Helpdesk</span></p>
                <p className="text-text-sub text-sm">Don't have an account? <span onClick={() => navigate('/register')} className="text-white font-semibold cursor-pointer gold-hover">Register here</span></p>
                <p onClick={() => navigate('/')} className="text-text-sub text-sm cursor-pointer gold-hover flex items-center justify-center gap-1">← <span className="underline">Back to Welcome</span></p>
            </div>
        </form>
    );
};

export default VerifyCredentials;
