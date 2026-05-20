import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cities, cityDistricts, ranks, validators, formatCnic, formatBadge, formatPhone } from '../../theme';
import { API_URL } from '../../utils/api';

const OfficerRegistration = () => {
    const navigate = useNavigate();
    const [fullName, setFullName] = useState('');
    const [badge, setBadge] = useState('');
    const [cnic, setCnic] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [rank, setRank] = useState('');
    const [city, setCity] = useState('');
    const [district, setDistrict] = useState('');
    const [stationName, setStationName] = useState('');
    const [password, setPassword] = useState('');
    
    // States for OTP Flow
    const [isOtpStep, setIsOtpStep] = useState(false);
    const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
    const [otpError, setOtpError] = useState('');
    const [timer, setTimer] = useState(600); // 10 minutes cache TTL
    const [resendTimer, setResendTimer] = useState(0); // 60s cooldown for resend button
    
    const [errors, setErrors] = useState({});
    const [generalError, setGeneralError] = useState('');
    const [shaking, setShaking] = useState(false);
    const [loading, setLoading] = useState(false);
    const [otpLoading, setOtpLoading] = useState(false);

    const otpInputRefs = useRef([]);

    // Countdown Timer logic
    useEffect(() => {
        let interval = null;
        if (isOtpStep && timer > 0) {
            interval = setInterval(() => {
                setTimer((prev) => prev - 1);
            }, 1000);
        } else if (timer === 0) {
            setOtpError('OTP has expired. Please request a new one.');
        }
        return () => clearInterval(interval);
    }, [isOtpStep, timer]);

    // Resend Timer logic
    useEffect(() => {
        let interval = null;
        if (resendTimer > 0) {
            interval = setInterval(() => {
                setResendTimer((prev) => prev - 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [resendTimer]);

    const validate = () => {
        const e = {};
        if (!validators.required(fullName)) {
            e.fullName = 'Full name is required';
        } else if (!validators.fullName(fullName)) {
            e.fullName = 'Name must be 3-100 alphabetic characters';
        }
        
        if (!validators.required(badge)) {
            e.badge = 'Badge number is required';
        } else if (!validators.badge(badge)) {
            e.badge = 'Format must be PK-XXXXX (e.g. PK-12345)';
        }
        
        if (!validators.required(cnic)) {
            e.cnic = 'CNIC is required';
        } else if (!validators.cnic(cnic)) {
            e.cnic = 'Use format: XXXXX-XXXXXXX-X';
        }
        
        if (!validators.required(email)) {
            e.email = 'Email address is required';
        } else if (!validators.email(email)) {
            e.email = 'Invalid email format';
        }

        if (phone && phone.trim() !== '') {
            if (!validators.phone(phone)) {
                e.phone = 'Phone must format as +92 3XXXXXXXXX (e.g. +92 3123456789)';
            }
        }

        if (!validators.required(rank)) e.rank = 'Rank is required';
        if (!validators.required(city)) e.city = 'City is required';
        if (!validators.required(district)) e.district = 'District is required';
        
        if (!validators.required(stationName)) {
            e.stationName = 'Police station name is required';
        } else if (!validators.stationName(stationName)) {
            e.stationName = 'Station name must be 3-100 characters';
        }
        
        if (!validators.required(password)) e.password = 'Password is required';
        else if (!validators.password(password)) e.password = 'Minimum 8 characters';
        
        return e;
    };

    const handleSignupRequest = async (e) => {
        if (e) e.preventDefault();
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
            const signupPayload = {
                cnic,
                full_name: fullName,
                email,
                phone: phone || null,
                badge_number: badge,
                rank,
                city,
                district,
                station_name: stationName,
                password
            };

            const response = await fetch(`${API_URL}/api/v1/admin/signup/request`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(signupPayload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || 'Failed to submit registration request.');
            }

            // Move to OTP stage
            setIsOtpStep(true);
            setTimer(600); // 10 minutes cache TTL
            setResendTimer(60); // 60 seconds resend cooldown
            setOtpDigits(['', '', '', '', '', '']);
            setOtpError('');
            
            // Wait briefly to focus first input
            setTimeout(() => {
                if (otpInputRefs.current[0]) {
                    otpInputRefs.current[0].focus();
                }
            }, 100);

        } catch (err) {
            setGeneralError(err.message);
            setShaking(true);
            setTimeout(() => setShaking(false), 500);
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (resendTimer > 0) return;
        setOtpLoading(true);
        setOtpError('');
        try {
            const response = await fetch(`${API_URL}/api/v1/admin/signup/request`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    cnic,
                    full_name: fullName,
                    email,
                    phone: phone || null,
                    badge_number: badge,
                    rank,
                    city,
                    district,
                    station_name: stationName,
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || 'Failed to resend OTP.');
            }

            setTimer(600); // Reset countdown to 10 mins
            setResendTimer(60); // Cooldown timer resets
            setOtpDigits(['', '', '', '', '', '']);
            setOtpError('A new OTP has been dispatched to your email address.');
            
            setTimeout(() => {
                if (otpInputRefs.current[0]) {
                    otpInputRefs.current[0].focus();
                }
            }, 100);

        } catch (err) {
            setOtpError(err.message);
        } finally {
            setOtpLoading(false);
        }
    };

    const handleOtpChange = (value, index) => {
        const val = value.replace(/\D/g, ''); // Allow digits only
        if (!val) {
            const newDigits = [...otpDigits];
            newDigits[index] = '';
            setOtpDigits(newDigits);
            return;
        }

        const newDigits = [...otpDigits];
        newDigits[index] = val[val.length - 1]; // Use last character entered
        setOtpDigits(newDigits);
        setOtpError('');

        // Auto advance to next input
        if (index < 5 && val) {
            otpInputRefs.current[index + 1].focus();
        }
    };

    const handleOtpKeyDown = (e, index) => {
        if (e.key === 'Backspace') {
            if (!otpDigits[index] && index > 0) {
                const newDigits = [...otpDigits];
                newDigits[index - 1] = '';
                setOtpDigits(newDigits);
                otpInputRefs.current[index - 1].focus();
            } else {
                const newDigits = [...otpDigits];
                newDigits[index] = '';
                setOtpDigits(newDigits);
            }
        }
    };

    const handleOtpPaste = (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').trim();
        if (/^\d{6}$/.test(pastedData)) {
            const digits = pastedData.split('');
            setOtpDigits(digits);
            setOtpError('');
            otpInputRefs.current[5].focus();
        }
    };

    const handleOtpSubmit = async (e) => {
        if (e) e.preventDefault();
        const otpString = otpDigits.join('');
        if (otpString.length < 6) {
            setOtpError('Please enter a complete 6-digit OTP code.');
            return;
        }

        setOtpLoading(true);
        setOtpError('');
        try {
            const response = await fetch(`${API_URL}/api/v1/admin/signup/verify`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    cnic,
                    otp: otpString
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || 'OTP verification failed.');
            }

            // Success redirect to Waiting for Verification Screen
            navigate('/waiting-verification', { replace: true });

        } catch (err) {
            setOtpError(err.message);
            setShaking(true);
            setTimeout(() => setShaking(false), 500);
        } finally {
            setOtpLoading(false);
        }
    };

    const handleCnicChange = (val) => {
        setCnic(formatCnic(val));
        if (errors.cnic) setErrors(prev => ({ ...prev, cnic: undefined }));
    };

    const clearError = (field) => {
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
    };

    const formatTime = (secs) => {
        const mins = Math.floor(secs / 60);
        const remSecs = secs % 60;
        return `${mins.toString().padStart(2, '0')}:${remSecs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="relative w-full">
            {/* OTP Glassmorphic Overlay/Screen */}
            {isOtpStep && (
                <div className="absolute inset-0 bg-[#0D1E11]/95 backdrop-blur-md rounded-2xl p-6 z-30 flex flex-col justify-center animate-fade-in">
                    <div className={`space-y-6 ${shaking ? 'shake' : ''}`}>
                        <div className="text-center">
                            <div className="mx-auto w-16 h-16 rounded-full bg-sach-gold/10 flex items-center justify-center mb-4 border border-sach-gold/20">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                            </div>
                            <h3 className="text-2xl font-extrabold text-white">Email Verification</h3>
                            <p className="text-text-sub text-sm mt-2 max-w-sm mx-auto">
                                We have sent a 6-digit verification code to the secure address: <br />
                                <strong className="text-white">{email}</strong>
                            </p>
                        </div>

                        <form onSubmit={handleOtpSubmit} className="space-y-6" noValidate>
                            <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                                {otpDigits.map((digit, idx) => (
                                    <input
                                        key={idx}
                                        ref={(el) => (otpInputRefs.current[idx] = el)}
                                        type="text"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handleOtpChange(e.target.value, idx)}
                                        onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                                        className="w-12 h-14 text-center text-xl font-bold rounded-xl text-white outline-none border transition-all duration-300"
                                        style={{
                                            backgroundColor: '#091509',
                                            borderColor: otpError ? '#DC2626' : '#0E1F12',
                                            boxShadow: 'none'
                                        }}
                                        autoFocus={idx === 0}
                                    />
                                ))}
                            </div>

                            {otpError && (
                                <div className="text-center text-red-alert text-sm font-semibold mt-2 animate-fade-in">
                                    {otpError}
                                </div>
                            )}

                            <div className="text-center text-text-sub text-xs">
                                Verification code expires in: <span className="text-sach-gold font-bold">{formatTime(timer)}</span>
                            </div>

                            <button
                                type="submit"
                                disabled={otpLoading || timer === 0}
                                className="btn-primary flex items-center justify-center gap-3 text-base tracking-wider"
                                style={{ opacity: (otpLoading || timer === 0) ? 0.6 : 1 }}
                            >
                                {otpLoading ? (
                                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                ) : (
                                    'CONFIRM VERIFICATION'
                                )}
                            </button>
                        </form>

                        <div className="text-center pt-2">
                            <button
                                onClick={handleResendOtp}
                                disabled={resendTimer > 0 || otpLoading}
                                className="text-sm font-semibold bg-transparent border-none text-white cursor-pointer gold-hover disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {resendTimer > 0 ? `Resend Code in ${resendTimer}s` : 'Resend Verification Code'}
                            </button>
                        </div>

                        <div className="text-center">
                            <span 
                                onClick={() => setIsOtpStep(false)} 
                                className="text-text-sub text-xs font-semibold cursor-pointer underline hover:text-white"
                            >
                                Edit registration info
                            </span>
                        </div>
                    </div>
                </div>
            )}

            <form onSubmit={handleSignupRequest} className={`space-y-4 ${shaking ? 'shake' : ''}`} noValidate autoComplete="new-password">
                <div className="mb-3">
                    <h2 className="text-2xl font-extrabold text-white mb-1">Officer Registration</h2>
                    <p className="text-text-sub text-sm">Create your new official credentials to access the SACH portal.</p>
                </div>

                {generalError && (
                    <div className="p-3 bg-red-alert/15 border border-red-alert/30 text-red-alert rounded-xl text-sm font-semibold animate-fade-in flex items-start gap-2">
                        <svg className="shrink-0 mt-0.5" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                        <span>{generalError}</span>
                    </div>
                )}

                <div>
                    <label className="field-label">Full Name (As per CNIC) <span className="required">*</span></label>
                    <input id="input-fullname" type="text" value={fullName} onChange={(e) => { setFullName(e.target.value); clearError('fullName'); }} placeholder="Muhammad Ali" className={`input-field ${errors.fullName ? 'input-error' : ''}`} autoComplete="new-password" />
                    {errors.fullName && <span className="field-error-msg">{errors.fullName}</span>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="field-label">Badge/Service No. <span className="required">*</span></label>
                        <input id="input-badge-reg" type="text" value={badge} onChange={(e) => { setBadge(formatBadge(e.target.value)); clearError('badge'); }} placeholder="e.g. PK-12345" className={`input-field ${errors.badge ? 'input-error' : ''}`} autoComplete="new-password" />
                        {errors.badge && <span className="field-error-msg">{errors.badge}</span>}
                    </div>
                    <div>
                        <label className="field-label">CNIC <span className="required">*</span></label>
                        <input id="input-cnic-reg" type="text" value={cnic} onChange={(e) => handleCnicChange(e.target.value)} placeholder="XXXXX-XXXXXXX-X" className={`input-field ${errors.cnic ? 'input-error' : ''}`} maxLength={15} autoComplete="new-password" />
                        {errors.cnic && <span className="field-error-msg">{errors.cnic}</span>}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="field-label">Email Address <span className="required">*</span></label>
                        <input id="input-email-reg" type="email" value={email} onChange={(e) => { setEmail(e.target.value); clearError('email'); }} placeholder="officer@sach.gov.pk" className={`input-field ${errors.email ? 'input-error' : ''}`} autoComplete="new-password" />
                        {errors.email && <span className="field-error-msg">{errors.email}</span>}
                    </div>
                    <div>
                        <label className="field-label">Phone Number <span className="text-text-sub text-[11px] font-normal">(Optional)</span></label>
                        <input id="input-phone-reg" type="tel" value={phone} onChange={(e) => { setPhone(formatPhone(e.target.value)); clearError('phone'); }} placeholder="+92 3XXXXXXXXX" className={`input-field ${errors.phone ? 'input-error' : ''}`} autoComplete="new-password" />
                        {errors.phone && <span className="field-error-msg">{errors.phone}</span>}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="field-label">Rank <span className="required">*</span></label>
                        <select id="select-rank" value={rank} onChange={(e) => { setRank(e.target.value); clearError('rank'); }} className={`select-field ${errors.rank ? 'input-error' : ''}`} autoComplete="new-password">
                            <option value="">Select Rank</option>
                            {ranks.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                        {errors.rank && <span className="field-error-msg">{errors.rank}</span>}
                    </div>
                    <div>
                        <label className="field-label">City <span className="required">*</span></label>
                        <select id="select-city-reg" value={city} onChange={(e) => { setCity(e.target.value); setDistrict(''); clearError('city'); }} className={`select-field ${errors.city ? 'input-error' : ''}`} autoComplete="new-password">
                            <option value="">Select City</option>
                            {cities.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        {errors.city && <span className="field-error-msg">{errors.city}</span>}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="field-label">District <span className="required">*</span></label>
                        <select id="select-district-reg" value={district} onChange={(e) => { setDistrict(e.target.value); clearError('district'); }} className={`select-field ${errors.district ? 'input-error' : ''}`} disabled={!city} autoComplete="new-password">
                            <option value="">{city ? 'Select District' : 'Select City First'}</option>
                            {city && (cityDistricts[city] || []).map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                        {errors.district && <span className="field-error-msg">{errors.district}</span>}
                    </div>
                    <div>
                        <label className="field-label">Police Station Name <span className="required">*</span></label>
                        <input id="input-station-reg" type="text" value={stationName} onChange={(e) => { setStationName(e.target.value); clearError('stationName'); }} placeholder="e.g. Gulberg Police Station" className={`input-field ${errors.stationName ? 'input-error' : ''}`} autoComplete="new-password" />
                        {errors.stationName && <span className="field-error-msg">{errors.stationName}</span>}
                    </div>
                </div>

                <div>
                    <label className="field-label">Create Secure Password <span className="required">*</span></label>
                    <input id="input-password" type="password" value={password} onChange={(e) => { setPassword(e.target.value); clearError('password'); }} placeholder="••••••••" className={`input-field ${errors.password ? 'input-error' : ''}`} autoComplete="new-password" />
                    {errors.password && <span className="field-error-msg">{errors.password}</span>}
                    {password && !errors.password && (
                        <div className="flex items-center gap-2 mt-2 animate-fade-in">
                            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                                <div className="h-full rounded-full transition-all duration-300" style={{
                                    width: password.length >= 12 ? '100%' : password.length >= 10 ? '75%' : password.length >= 8 ? '50%' : '25%',
                                    backgroundColor: password.length >= 12 ? '#4CAF50' : password.length >= 10 ? '#D4AF37' : password.length >= 8 ? '#D4AF37' : '#DC2626'
                                }} />
                            </div>
                            <span className="text-[11px] font-medium" style={{ color: password.length >= 12 ? '#4CAF50' : password.length >= 8 ? '#D4AF37' : '#DC2626' }}>
                                {password.length >= 12 ? 'Strong' : password.length >= 8 ? 'Medium' : 'Weak'}
                            </span>
                        </div>
                    )}
                </div>

                <button id="btn-submit-reg" type="submit" disabled={loading} className="btn-primary text-base tracking-wider mt-2 flex items-center justify-center gap-2">
                    {loading ? (
                        <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                        'SUBMIT FOR REVIEW'
                    )}
                </button>

                <div className="text-center space-y-2 pt-1">
                    <p className="text-text-sub text-sm">Already have an account? <span onClick={() => navigate('/login')} className="text-white font-semibold cursor-pointer gold-hover">Sign in</span></p>
                    <p onClick={() => navigate('/')} className="text-text-sub text-sm cursor-pointer gold-hover flex items-center justify-center gap-1">← <span className="underline">Back to Welcome</span></p>
                </div>
            </form>
        </div>
    );
};

export default OfficerRegistration;
