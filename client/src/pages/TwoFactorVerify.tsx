import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const TwoFactorVerify: React.FC = () => {
  const { verify2FA } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [backupCode, setBackupCode] = useState<string>('');
  const [useBackupCode, setUseBackupCode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const loginData = location.state as {
    tempToken: string;
    email: string;
    password?: string;
    requiresEmailVerification?: boolean;
  };

  React.useEffect(() => {
    if (!loginData?.tempToken) {
      navigate('/login');
    }
  }, [loginData, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!verificationCode && !backupCode) {
      setError('Please enter either a verification code or backup code');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const success = await verify2FA(
        loginData.tempToken,
        loginData.email,
        loginData.password || '',
        useBackupCode ? undefined : verificationCode,
        useBackupCode ? backupCode : undefined
      );
      
      if (success) {
        navigate('/dashboard');
      } else {
        setError('Invalid verification code. Please try again.');
      }
    } catch (error: any) {
      setError(error.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate('/login');
  };

  if (!loginData?.tempToken) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-md mx-auto">
        <div className="bg-white shadow-lg rounded-lg p-8">
          <div className="flex items-center justify-center mb-6">
            <Shield className="h-12 w-12 text-blue-600" />
            <h1 className="ml-3 text-2xl font-bold text-gray-900">Two-Factor Authentication</h1>
          </div>

          <div className="mb-6">
            <p className="text-gray-600 text-center">
              {loginData?.requiresEmailVerification || !loginData?.password 
                ? 'Nhập mã xác thực (OTP) đã được gửi đến email của bạn để hoàn tất đăng nhập.'
                : 'Nhập mã xác thực từ ứng dụng authenticator để hoàn tất đăng nhập.'}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              {!loginData?.requiresEmailVerification && loginData?.password && (
                <div className="flex items-center justify-between mb-4">
                  <label className="text-sm font-medium text-gray-700">Phương thức xác thực</label>
                  <div className="flex space-x-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="method"
                        checked={!useBackupCode}
                        onChange={() => setUseBackupCode(false)}
                        className="mr-2"
                      />
                      <span className="text-sm">Ứng dụng Authenticator</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="method"
                        checked={useBackupCode}
                        onChange={() => setUseBackupCode(true)}
                        className="mr-2"
                      />
                      <span className="text-sm">Mã dự phòng</span>
                    </label>
                  </div>
                </div>
              )}

              {!useBackupCode ? (
                <div>
                  <label htmlFor="verificationCode" className="block text-sm font-medium text-gray-700 mb-2">
                    Mã xác thực (6 số)
                  </label>
                  <input
                    id="verificationCode"
                    type="text"
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-2xl tracking-widest"
                    placeholder="000000"
                    autoFocus
                    required
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="backupCode" className="block text-sm font-medium text-gray-700 mb-2">
                    Backup Code
                  </label>
                  <input
                    id="backupCode"
                    type="text"
                    value={backupCode}
                    onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    placeholder="XXXXXXXX"
                    autoFocus
                    required
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    Enter one of your 8-character backup codes
                  </p>
                </div>
              )}
            </div>

            <div className="flex space-x-4">
              <button
                type="button"
                onClick={handleBack}
                className="flex-1 bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 flex items-center justify-center"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Login
              </button>
              <button
                type="submit"
                disabled={loading || (!verificationCode && !backupCode)}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Đang xác thực...
                  </div>
                ) : (
                  'Xác thực & Đăng nhập'
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Can't access your authenticator app?{' '}
              <button
                onClick={() => setUseBackupCode(!useBackupCode)}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Use a backup code
              </button>
            </p>
          </div>

          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h3 className="text-sm font-semibold text-blue-800 mb-2">Having trouble?</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Make sure your device's time is correct</li>
              <li>• Try syncing your authenticator app</li>
              <li>• Use a backup code if you can't access your app</li>
              <li>• Contact support if you continue to have issues</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TwoFactorVerify;
