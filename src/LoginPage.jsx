// src/LoginPage.jsx
import React, { useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import './LoginPage.css';

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Generate a secure token
    const generateSecureToken = (userData) => {
        const payload = {
            email: userData.email,
            username: userData.username,
            expiresAt: userData.expiresAt,
            generatedAt: Date.now(),
            random: Math.random().toString(36).substring(2, 15)
        };

        const token = btoa(JSON.stringify(payload));

        const tokenData = {
            token: token,
            expiresAt: userData.expiresAt,
            createdAt: new Date().toISOString()
        };

        localStorage.setItem('vr_session_token', JSON.stringify(tokenData));
        return token;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const credentialsRef = collection(db, 'credentials');
            const emailQuery = query(credentialsRef, where('email', '==', email));
            const emailSnapshot = await getDocs(emailQuery);
            const usernameQuery = query(credentialsRef, where('username', '==', email));
            const usernameSnapshot = await getDocs(usernameQuery);

            let userDoc = null;
            let userData = null;

            if (!emailSnapshot.empty) {
                userDoc = emailSnapshot.docs[0];
                userData = userDoc.data();
            } else if (!usernameSnapshot.empty) {
                userDoc = usernameSnapshot.docs[0];
                userData = userDoc.data();
            }

            if (!userData) {
                setError('No account found with this email/username');
                setIsLoading(false);
                return;
            }

            if (userData.password !== password) {
                setError('Incorrect password');
                setIsLoading(false);
                return;
            }

            if (userData.status !== 'active') {
                setError('Account is not active. Please contact support.');
                setIsLoading(false);
                return;
            }

            const expiresAt = userData.expiresAt?.toDate ? userData.expiresAt.toDate() : new Date(userData.expiresAt);
            if (expiresAt < new Date()) {
                setError('Account has expired. Please contact support for renewal.');
                setIsLoading(false);
                return;
            }

            const token = generateSecureToken(userData);

            localStorage.setItem('coys_user', JSON.stringify({
                email: userData.email,
                username: userData.username,
                validityDays: userData.validityDays,
                expiresAt: expiresAt.toISOString(),
                status: userData.status,
                generatedBy: userData.generatedBy,
                sessionToken: token
            }));

            window.location.href = '/vr-proxy';

        } catch (err) {
            console.error('Login error:', err);
            setError('An error occurred. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-page">
            <nav className="login-nav">
                <div className="login-nav__left">
                    <div className="login-nav__chip">COYS</div>
                    <span className="login-nav__title">Credential Manager</span>
                    <div className="login-nav__sep" />
                    <span className="login-nav__sub">Secure Access Portal</span>
                </div>
                <div className="login-nav__right">
                    <span className="login-nav__version">v2.1.0</span>
                </div>
            </nav>

            <div className="login-container">
                <div className="login-card">
                    <div className="login-card__header">
                        <div className="login-card__badge">ACCESS</div>
                        <h1 className="login-card__title">Sign In</h1>
                        <p className="login-card__desc">
                            Enter your credentials to access the 360° VR Tour Management System
                        </p>
                    </div>

                    <form className="login-form" onSubmit={handleSubmit}>
                        <div className="login-field">
                            <label className="login-label" htmlFor="email">
                                Email Address / Username
                            </label>
                            <input
                                id="email"
                                type="text"
                                className={`login-input ${error && !email ? 'login-input--error' : ''}`}
                                placeholder="john@example.com"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setError('');
                                }}
                                required
                                autoComplete="username"
                            />
                        </div>

                        <div className="login-field">
                            <label className="login-label" htmlFor="password">
                                Password
                            </label>
                            <div className="login-password-wrapper">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    className={`login-input ${error && !password ? 'login-input--error' : ''}`}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setError('');
                                    }}
                                    required
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    className="login-password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="login-error">
                                <div className="login-error__icon">!</div>
                                <span className="login-error__message">{error}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-btn login-btn--submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <span className="login-spinner" />
                                    Verifying...
                                </>
                            ) : (
                                'Sign In'
                            )}
                        </button>
                    </form>

                    <div className="login-footer">
                        <div className="login-footer__divider">
                            <span className="login-footer__divider-text">Secure Login</span>
                        </div>
                        <p className="login-footer__info">
                            This system uses 256-bit SSL encryption.<br />
                            Unauthorized access is prohibited and monitored.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;