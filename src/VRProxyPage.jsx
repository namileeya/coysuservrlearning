// src/VRProxyPage.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const VRProxyPage = () => {
    const [isValidating, setIsValidating] = useState(true);
    const [isAuthorized, setIsAuthorized] = useState(false);
    const navigate = useNavigate();

    const validateSession = () => {
        const user = localStorage.getItem('coys_user');
        const sessionToken = localStorage.getItem('vr_session_token');

        if (!user || !sessionToken) {
            navigate('/login');
            return false;
        }

        try {
            const userData = JSON.parse(user);
            const tokenData = JSON.parse(sessionToken);

            if (userData.status !== 'active') {
                localStorage.removeItem('coys_user');
                localStorage.removeItem('vr_session_token');
                navigate('/login');
                return false;
            }

            if (new Date(userData.expiresAt) < new Date()) {
                localStorage.removeItem('coys_user');
                localStorage.removeItem('vr_session_token');
                navigate('/login');
                return false;
            }

            const expectedToken = userData.sessionToken;
            if (tokenData.token !== expectedToken) {
                localStorage.removeItem('coys_user');
                localStorage.removeItem('vr_session_token');
                navigate('/login');
                return false;
            }

            if (new Date(tokenData.expiresAt) < new Date()) {
                localStorage.removeItem('coys_user');
                localStorage.removeItem('vr_session_token');
                navigate('/login');
                return false;
            }

            return true;
        } catch (err) {
            console.error('Validation error:', err);
            localStorage.removeItem('coys_user');
            localStorage.removeItem('vr_session_token');
            navigate('/login');
            return false;
        }
    };

    useEffect(() => {
        const authorized = validateSession();
        setIsAuthorized(authorized);
        setIsValidating(false);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('coys_user');
        localStorage.removeItem('vr_session_token');
        navigate('/login');
    };

    const refreshToken = () => {
        const user = localStorage.getItem('coys_user');
        if (user) {
            const userData = JSON.parse(user);
            const newPayload = {
                email: userData.email,
                username: userData.username,
                expiresAt: userData.expiresAt,
                generatedAt: Date.now(),
                random: Math.random().toString(36).substring(2, 15)
            };
            const newToken = btoa(JSON.stringify(newPayload));

            const newTokenData = {
                token: newToken,
                expiresAt: userData.expiresAt,
                createdAt: new Date().toISOString()
            };

            localStorage.setItem('vr_session_token', JSON.stringify(newTokenData));
            userData.sessionToken = newToken;
            localStorage.setItem('coys_user', JSON.stringify(userData));
        }
    };

    useEffect(() => {
        if (isAuthorized) {
            const interval = setInterval(refreshToken, 5 * 60 * 1000);
            return () => clearInterval(interval);
        }
    }, [isAuthorized]);

    if (isValidating) {
        return (
            <div style={{
                height: '100vh',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#0f172a',
                color: 'white',
                fontFamily: 'IBM Plex Sans, sans-serif'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div className="login-spinner" style={{ margin: '0 auto 20px' }}></div>
                    <p>Validating secure session...</p>
                </div>
            </div>
        );
    }

    if (!isAuthorized) {
        return null;
    }

    return (
        <div style={{
            height: '100vh',
            width: '100%',
            position: 'relative',
            background: '#000'
        }}>
            <button
                onClick={handleLogout}
                style={{
                    position: 'fixed',
                    top: '20px',
                    right: '20px',
                    zIndex: 1000,
                    padding: '8px 16px',
                    background: '#ef4444',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontFamily: 'IBM Plex Sans, sans-serif',
                    fontWeight: 500,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                }}
            >
                Logout
            </button>

            <div style={{
                position: 'fixed',
                bottom: '20px',
                right: '20px',
                zIndex: 1000,
                padding: '6px 12px',
                background: 'rgba(0,0,0,0.7)',
                color: '#93c5fd',
                borderRadius: '6px',
                fontSize: '11px',
                fontFamily: 'IBM Plex Mono, monospace'
            }}>
                Session Active
            </div>

            <iframe
                src={`https://novoreperio.com/360tour/shell/vr/?token=${localStorage.getItem('vr_session_token')}&referrer=protected`}
                style={{
                    width: '100%',
                    height: '100%',
                    border: 'none'
                }}
                title="VR Tour"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
            />
        </div>
    );
};

export default VRProxyPage;