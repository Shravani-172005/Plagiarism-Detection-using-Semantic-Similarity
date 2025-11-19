import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import emailjs from '@emailjs/browser';
import { useAuth } from '../contexts/AuthContext';

export function OtpVerification() {
  const [otpInput, setOtpInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes (in seconds)
  const navigate = useNavigate();
  const { signUp } = useAuth();

  // Countdown timer for OTP expiry
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleVerify = async () => {
    const storedOtp = localStorage.getItem('otp');
    const email = localStorage.getItem('email') || '';
    const password = localStorage.getItem('password') || '';

    if (!storedOtp) {
      setError('OTP has expired. Please request a new one.');
      return;
    }

    if (timeLeft <= 0) {
      setError('OTP expired. Please resend to get a new one.');
      return;
    }

    setLoading(true);
    try {
      if (otpInput === storedOtp) {
        await signUp(email, password);
        localStorage.removeItem('otp');
        localStorage.removeItem('email');
        localStorage.removeItem('password');
        navigate('/dashboard');
      } else {
        setError('Invalid OTP. Please try again.');
      }
    } catch (err) {
      console.error('Error verifying OTP:', err);
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    const email = localStorage.getItem('email');
    if (!email) {
      setError('Email not found. Please sign up again.');
      return;
    }

    setLoading(true);
    try {
      // Generate new OTP
      const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
      localStorage.setItem('otp', newOtp);
      setTimeLeft(600); // Reset timer to 10 minutes

      // Send OTP via EmailJS
      await emailjs.send(
        'service_st2fsbn', // Your service ID
        'template_sisvkc4', // Your template ID
        {
          to_email: email,
          message: newOtp, // Match template variable
        },
        '2Fh_X2BJavqquCjx3' // Your public key
      );

      setError('');
      alert('A new OTP has been sent to your email!');
    } catch (err) {
      console.error('Error resending OTP:', err);
      setError('Failed to resend OTP. Try again later.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to format countdown timer (mm:ss)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <h2 className="text-2xl font-bold text-slate-900 mb-4 text-center">
          Verify Your Email
        </h2>
        <p className="text-slate-600 text-center mb-4">
          Enter the OTP sent to your registered email
        </p>

        <input
          type="text"
          value={otpInput}
          onChange={(e) => setOtpInput(e.target.value)}
          placeholder="Enter 6-digit OTP"
          maxLength={6}
          className="w-full px-4 py-2 border border-slate-300 rounded-lg mb-4 text-center focus:ring-2 focus:ring-blue-500 outline-none"
        />

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4 text-center">
            {error}
          </div>
        )}

        {/* OTP Timer */}
        <div className="text-center text-slate-600 text-sm mb-4">
          {timeLeft > 0 ? (
            <p>OTP expires in <span className="font-semibold">{formatTime(timeLeft)}</span></p>
          ) : (
            <p className="text-red-600 font-semibold">OTP expired</p>
          )}
        </div>

        {/* Verify Button */}
        <button
          onClick={handleVerify}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
        >
          {loading ? 'Verifying...' : 'Verify OTP'}
        </button>

        {/* Resend OTP Button */}
        <div className="mt-4 text-center">
          <button
            onClick={handleResendOtp}
            disabled={loading || timeLeft > 540} // allow resend after 1 min
            className={`text-sm font-medium ${
              timeLeft > 540
                ? 'text-slate-400 cursor-not-allowed'
                : 'text-blue-600 hover:text-blue-700'
            }`}
          >
            Resend OTP
          </button>
          {timeLeft > 540 && (
            <p className="text-xs text-slate-500 mt-1">
              You can resend after {formatTime(timeLeft - 540)}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
