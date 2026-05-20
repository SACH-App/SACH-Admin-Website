import React from 'react';
import { useNavigate } from 'react-router-dom';

const WaitingReview = () => {
    const navigate = useNavigate();

    return (
        <div className="space-y-6">
            <div className="text-center py-4">
                <div className="mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-6 relative overflow-hidden" 
                     style={{
                         background: 'rgba(212, 175, 55, 0.08)',
                         border: '1.5px solid rgba(212, 175, 55, 0.25)',
                         boxShadow: '0 0 25px rgba(212, 175, 55, 0.15)'
                     }}>
                    {/* Pulsing glow inside */}
                    <div className="absolute inset-0 bg-sach-gold/5 animate-pulse rounded-full" />
                    
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" strokeWidth="2.2" className="animate-pulse">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                    </svg>
                </div>
                
                <h2 className="text-3xl font-extrabold text-white mb-2">Clearance Processing</h2>
                <p className="text-text-sub text-sm tracking-wide uppercase font-semibold">SACH Security Verification</p>
            </div>

            <div className="info-box space-y-3" style={{ background: 'rgba(1, 118, 58, 0.03)', borderColor: 'rgba(1, 118, 58, 0.15)' }}>
                <div className="flex items-start gap-3">
                    <span className="mt-0.5 shrink-0" style={{ color: '#D4AF37' }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    </span>
                    <div className="space-y-1">
                        <p className="text-white text-sm font-bold">Credential Clearance Check</p>
                        <p className="text-text-sub text-xs leading-relaxed">
                            Your official registration payload has been validated and saved. The provided service details and CNIC are currently undergoing active security clearance validation.
                        </p>
                    </div>
                </div>
            </div>

            <div className="security-warning" style={{ background: 'rgba(212, 175, 55, 0.02)', borderColor: 'rgba(212, 175, 55, 0.15)' }}>
                <div className="flex items-start gap-3">
                    <span className="mt-0.5 shrink-0" style={{ color: '#D4AF37' }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                    </span>
                    <div className="space-y-1">
                        <p className="text-white text-xs font-bold uppercase tracking-wider" style={{ color: '#D4AF37' }}>Review Status</p>
                        <p className="text-text-sub text-xs leading-relaxed">
                            Administrative activations are processed within <strong className="text-white">24 to 48 hours</strong>. Once your identity is verified by the central administrative body, an confirmation email will be dispatched.
                        </p>
                    </div>
                </div>
            </div>

            <button 
                id="btn-back-signin" 
                onClick={() => navigate('/login')} 
                className="btn-primary text-base tracking-wider flex items-center justify-center gap-2"
            >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                RETURN TO SIGN IN
            </button>

            <div className="text-center pt-2">
                <p className="text-text-sub text-sm">Need urgent clearance? <span className="text-white font-bold cursor-pointer gold-hover">Contact Helpdesk</span></p>
            </div>
        </div>
    );
};

export default WaitingReview;
