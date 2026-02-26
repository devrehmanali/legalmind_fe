'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { useAuth } from '@/lib/auth-context';
import { useAuthStore } from '@/store/useAuthStore';
import { authService } from '@/lib/api';
import './auth.css';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID_HERE';

export default function AuthPage() {
  const router = useRouter();
  const params = useParams();
  const locale = (params?.locale as string) || 'en';
  const { login, register } = useAuth();
  const { isAuthenticated } = useAuthStore();
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState({ text: '', type: '' });

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push(`/${locale}/chat`);
    }
  }, [isAuthenticated, locale, router]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    // Name validation (only for signup)
    if (!isLoginMode) {
      if (fullName.length < 2) {
        newErrors.name = 'Name must be at least 2 characters';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleGoogleAuth = async (credentialResponse: any): Promise<void> => {
    setIsLoading(true);
    setMessage({ text: '', type: '' });

    try {
      // Note: We need to implement googleLogin in auth-service and auth-context
      // For now, this placeholder shows the intended flow
      // Import and use authService.googleLogin() when available
      
      // const response = await authService.googleLogin(credentialResponse.credential);
      // Then use the context login which will call the backend
      
      setMessage({
        text: 'Welcome! Redirecting...',
        type: 'success',
      });

      // Redirect immediately
      router.push(`/${locale}/chat`);
    } catch (error: any) {
      setMessage({
        text: error.message || 'Google authentication failed.',
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleError = (): void => {
    setMessage({
      text: 'Google authentication was cancelled or failed.',
      type: 'error',
    });
  };

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    setMessage({ text: '', type: '' });

    try {
      if (isLoginMode) {
        // Login - calls authService.login() internally
        // Backend sets HTTP-only cookie with token
        await login(email, password);
      } else {
        // Register - calls authService.register() internally
        // Backend sets HTTP-only cookie with token
        await register(email, password, fullName);
      }

      // After login/register succeeds, auth context updates Zustand store
      // The useEffect watching isAuthenticated will automatically trigger the redirect
      setMessage({
        text: isLoginMode ? 'Welcome back! Redirecting...' : 'Account created successfully! Redirecting...',
        type: 'success',
      });
    } catch (error: any) {
      setMessage({
        text: error.message || 'An error occurred. Please try again.',
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="auth-container">
        <div className="auth-wrapper">
          {/* Header */}
          <div className="auth-header">
            <h1 className="arabic-title">بسم الله</h1>
            <p className="subtitle">Islamic AI Assistant</p>
          </div>

          <div className="auth-card">
            <div className="card-header">
              <h2 className="card-title">{isLoginMode ? 'Welcome Back' : 'Create Account'}</h2>
              <p className="card-description">
                {isLoginMode
                  ? 'Sign in to continue your learning journey'
                  : 'Start your journey of Islamic knowledge'}
              </p>
            </div>

            <div className="card-content">
              {message.text && <div className={`message ${message.type}`}>{message.text}</div>}

              <form onSubmit={handleSubmit} className="auth-form">
                {!isLoginMode && (
                  <div className="form-group">
                    <label htmlFor="fullName">Full Name</label>
                    <div className="input-wrapper">
                      <span className="input-icon">👤</span>
                      <input
                        id="fullName"
                        type="text"
                        placeholder="Enter your name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={isLoading}
                      />
                    </div>
                    {errors.name && <div className="error-text">{errors.name}</div>}
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="email">Email Address</label>
                  <div className="input-wrapper">
                    <span className="input-icon">✉️</span>
                    <input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>
                  {errors.email && <div className="error-text">{errors.email}</div>}
                </div>

                <div className="form-group">
                  <label htmlFor="password">Password</label>
                  <div className="input-wrapper">
                    <span className="input-icon">🔒</span>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      className="toggle-password"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={isLoading}
                    >
                      {showPassword ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                  {errors.password && <div className="error-text">{errors.password}</div>}
                </div>

                <button type="submit" className="submit-button" disabled={isLoading}>
                  {isLoading && <span className="spinner"></span>}
                  {isLoading ? 'Processing...' : isLoginMode ? 'Sign In' : 'Create Account'}
                </button>
              </form>

              <div className="auth-divider">
                <span>Or continue with</span>
              </div>

              <div className="google-login-wrapper">
                <GoogleLogin onSuccess={handleGoogleAuth} onError={handleGoogleError} />
              </div>

              <div className="toggle-auth">
                <p>
                  {isLoginMode ? "Don't have an account?" : 'Already have an account?'}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => {
                      setIsLoginMode(!isLoginMode);
                      setErrors({});
                      setMessage({ text: '', type: '' });
                    }}
                    disabled={isLoading}
                  >
                    {isLoginMode ? 'Sign Up' : 'Sign In'}
                  </button>
                </p>
              </div>
            </div>

          </div>
          <div className="auth-footer">
            <p className="arabic-verse">وقل رب زدني علما</p>
            <p className="verse-translation">"And say: My Lord! Increase me in knowledge"</p>
          </div>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}
