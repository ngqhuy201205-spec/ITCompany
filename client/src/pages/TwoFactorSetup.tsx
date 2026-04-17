import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, CheckCircle, AlertCircle, Copy, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

const TwoFactorSetup: React.FC = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  
  const [step, setStep] = useState<'setup' | 'verify' | 'success'>('setup');
  const [qrCode, setQrCode] = useState<string>('');
  const [secret, setSecret] = useState<string>('');
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [copiedSecret, setCopiedSecret] = useState<boolean>(false);
  const [copiedCodes, setCopiedCodes] = useState<boolean>(false);

  useEffect(() => {
    setupTwoFactor();
  }, []);

  const setupTwoFactor = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await authAPI.setup2FA();
      
      if (response.success && response.data) {
        setQrCode(response.data.qrCode);
        setSecret(response.data.secret);
      } else {
        setError(response.message || 'Failed to setup 2FA');
      }
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to setup 2FA');
    } finally {
      setLoading(false);
    }
  };

  const enableTwoFactor = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setError('Please enter a valid 6-digit verification code');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const response = await authAPI.enable2FA(verificationCode);
      
      if (response.success && response.data) {
        setBackupCodes(response.data.backupCodes);
        setStep('success');
        
        // Update user context to reflect 2FA enabled
        if (user) {
          updateUser({ twoFactorEnabled: true } as any);
        }
      } else {
        setError(response.message || 'Invalid verification code');
      }
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to enable 2FA');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string, type: 'secret' | 'codes') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'secret') {
        setCopiedSecret(true);
        setTimeout(() => setCopiedSecret(false), 2000);
      } else {
        setCopiedCodes(true);
        setTimeout(() => setCopiedCodes(false), 2000);
      }
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const downloadBackupCodes = () => {
    const element = document.createElement('a');
    const file = new Blob([backupCodes.join('\n')], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = 'backup-codes.txt';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleDisable2FA = async () => {
    const password = prompt('Please enter your password to disable 2FA:');
    if (!password) return;

    try {
      setLoading(true);
      setError('');
      
      const response = await authAPI.disable2FA(password);
      
      if (response.success) {
        // Update user context to reflect 2FA disabled
        if (user) {
          updateUser({ twoFactorEnabled: false } as any);
        }
        navigate('/profile');
      } else {
        setError(response.message || 'Failed to disable 2FA');
      }
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to disable 2FA');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'setup') {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-white shadow-lg rounded-lg p-8">
            <div className="flex items-center justify-center mb-6">
              <Shield className="h-12 w-12 text-blue-600" />
              <h1 className="ml-3 text-2xl font-bold text-gray-900">Setup Two-Factor Authentication</h1>
            </div>

            <div className="mb-6">
              <p className="text-gray-600 text-center">
                Two-factor authentication adds an extra layer of security to your account.
                Scan the QR code below with your authenticator app.
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex items-center">
                <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
                <span className="text-red-700">{error}</span>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : qrCode ? (
              <div className="space-y-6">
                <div className="flex justify-center">
                  <img 
                    src={qrCode} 
                    alt="2FA QR Code" 
                    className="border-2 border-gray-200 rounded-lg"
                  />
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700">Secret Key:</label>
                    <button
                      onClick={() => copyToClipboard(secret, 'secret')}
                      className="flex items-center text-blue-600 hover:text-blue-700 text-sm"
                    >
                      {copiedSecret ? <CheckCircle className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                      {copiedSecret ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <div className="font-mono text-sm bg-white p-2 border border-gray-200 rounded">
                    {secret}
                  </div>
                </div>

                <div className="text-sm text-gray-600">
                  <p className="mb-2"><strong>Recommended apps:</strong></p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Google Authenticator</li>
                    <li>Microsoft Authenticator</li>
                    <li>Authy</li>
                    <li>1Password</li>
                  </ul>
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={() => setStep('verify')}
                    className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    Continue
                  </button>
                  <button
                    onClick={() => navigate('/profile')}
                    className="flex-1 bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'verify') {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-white shadow-lg rounded-lg p-8">
            <div className="flex items-center justify-center mb-6">
              <Shield className="h-12 w-12 text-blue-600" />
              <h1 className="ml-3 text-2xl font-bold text-gray-900">Verify 2FA</h1>
            </div>

            <div className="mb-6">
              <p className="text-gray-600 text-center">
                Enter the 6-digit code from your authenticator app to enable 2FA.
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex items-center">
                <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
                <span className="text-red-700">{error}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
                  Verification Code
                </label>
                <input
                  id="code"
                  type="text"
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-2xl tracking-widest"
                  placeholder="000000"
                  autoFocus
                />
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={() => setStep('setup')}
                  className="flex-1 bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Back
                </button>
                <button
                  onClick={enableTwoFactor}
                  disabled={loading || verificationCode.length !== 6}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Enable 2FA'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-white shadow-lg rounded-lg p-8">
            <div className="flex items-center justify-center mb-6">
              <CheckCircle className="h-12 w-12 text-green-600" />
              <h1 className="ml-3 text-2xl font-bold text-gray-900">2FA Enabled Successfully!</h1>
            </div>

            <div className="mb-6">
              <p className="text-gray-600 text-center">
                Two-factor authentication is now enabled for your account. Save your backup codes in a secure location.
              </p>
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg mb-6">
              <h3 className="text-lg font-semibold text-yellow-800 mb-3">Backup Codes</h3>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {backupCodes.map((code, index) => (
                  <div key={index} className="bg-white p-2 border border-yellow-200 rounded font-mono text-sm">
                    {code}
                  </div>
                ))}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => copyToClipboard(backupCodes.join('\n'), 'codes')}
                  className="flex items-center text-yellow-700 hover:text-yellow-800 text-sm"
                >
                  {copiedCodes ? <CheckCircle className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                  {copiedCodes ? 'Copied!' : 'Copy All'}
                </button>
                <button
                  onClick={downloadBackupCodes}
                  className="flex items-center text-yellow-700 hover:text-yellow-800 text-sm"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Download
                </button>
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => navigate('/profile')}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Go to Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default TwoFactorSetup;
