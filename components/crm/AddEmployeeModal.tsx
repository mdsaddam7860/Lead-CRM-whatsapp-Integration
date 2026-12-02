'use client';

import React, { useState, useRef } from 'react';
import { X, UserPlus, Mail, Lock, Shield, Eye, EyeOff, Loader2, Check, Copy, Share2, Send, CheckCircle2, Camera, Trash2, IndianRupee, Target, PhoneCall } from 'lucide-react';

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'CALLER' | 'MANAGER'>('CALLER');
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [monthlySalary, setMonthlySalary] = useState<string>('');
  const [targetMultiplier, setTargetMultiplier] = useState<number>(5);
  const [isCustomMultiplier, setIsCustomMultiplier] = useState<boolean>(false);
  const [monthlyRevenueTarget, setMonthlyRevenueTarget] = useState<string>('');
  const [dailyCallTarget, setDailyCallTarget] = useState<number>(50);
  const [sendEmail, setSendEmail] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Success view state
  const [createdEmployee, setCreatedEmployee] = useState<{
    name: string;
    email: string;
    password: string;
    role: string;
    emailSent: boolean;
    monthlySalary?: number;
    monthlyRevenueTarget?: number;
    dailyCallTarget?: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleSalaryChange = (val: string) => {
    setMonthlySalary(val);
    const sal = parseFloat(val);
    if (!isNaN(sal) && sal > 0) {
      setMonthlyRevenueTarget(String(Math.round(sal * targetMultiplier)));
    } else {
      setMonthlyRevenueTarget('');
    }
  };

  const handleMultiplierChange = (mult: number) => {
    setTargetMultiplier(mult);
    const sal = parseFloat(monthlySalary);
    if (!isNaN(sal) && sal > 0) {
      setMonthlyRevenueTarget(String(Math.round(sal * mult)));
    }
  };

  const handleRevenueTargetChange = (val: string) => {
    setMonthlyRevenueTarget(val);
    const rev = parseFloat(val);
    const sal = parseFloat(monthlySalary);
    if (!isNaN(rev) && !isNaN(sal) && sal > 0) {
      const computedMult = Math.round((rev / sal) * 10) / 10;
      if (computedMult > 0) {
        setTargetMultiplier(computedMult);
      }
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (JPG, PNG, WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 256;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height = Math.round((height * MAX_SIZE) / width);
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width = Math.round((width * MAX_SIZE) / height);
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setAvatarUrl(compressedDataUrl);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    setName('');
    setEmail('');
    setPassword('');
    setAvatarUrl('');
    setMonthlySalary('');
    setTargetMultiplier(5);
    setIsCustomMultiplier(false);
    setMonthlyRevenueTarget('');
    setDailyCallTarget(50);
    setCreatedEmployee(null);
    setError(null);
    setCopied(false);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    setIsLoading(true);
    setError(null);

    const salNum = parseFloat(monthlySalary) || 0;
    const revTargetNum = parseFloat(monthlyRevenueTarget) || (salNum * targetMultiplier);

    try {
      const res = await fetch('/api/crm/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
          role,
          avatar_url: avatarUrl || null,
          monthly_salary: salNum,
          target_multiplier: targetMultiplier,
          monthly_revenue_target: revTargetNum,
          daily_call_target: Number(dailyCallTarget) || 50,
          sendEmail,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setCreatedEmployee({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
          role,
          emailSent: sendEmail,
          monthlySalary: salNum,
          monthlyRevenueTarget: revTargetNum,
          dailyCallTarget: Number(dailyCallTarget) || 50,
        });
        onSuccess();
      } else {
        setError(data.error || 'Failed to add employee');
      }
    } catch (err: any) {
      setError(err.message || 'Network error adding employee');
    } finally {
      setIsLoading(false);
    }
  };

  const copyCredentials = () => {
    if (!createdEmployee) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const text = `👋 Welcome to the Team, ${createdEmployee.name}!\n\nHere are your CRM Portal Login Credentials:\n🌐 Portal Link: ${origin}\n📧 Login Email: ${createdEmployee.email}\n🔑 Password: ${createdEmployee.password}\n🛡️ Assigned Role: ${createdEmployee.role}\n\nPlease keep your credentials safe and do not share them.`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const shareViaWhatsApp = () => {
    if (!createdEmployee) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const text = `👋 Welcome to the Team, ${createdEmployee.name}!\n\nHere are your CRM Portal Login Credentials:\n🌐 Portal Link: ${origin}\n📧 Login Email: ${createdEmployee.email}\n🔑 Password: ${createdEmployee.password}\n🛡️ Assigned Role: ${createdEmployee.role}\n\nPlease login and start your shift!`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-md rounded-3xl border border-slate-800 shadow-2xl overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              createdEmployee
                ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                : 'bg-indigo-600/20 text-indigo-400 border-indigo-500/30'
            }`}>
              {createdEmployee ? <CheckCircle2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                {createdEmployee ? 'Account Created Successfully!' : 'Add New Staff / Employee'}
              </h3>
              <p className="text-xs text-slate-400">
                {createdEmployee ? 'Share credentials with the new employee' : 'Create login credentials and assign role'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content: Form OR Success Card */}
        {createdEmployee ? (
          <div className="p-6 space-y-5 animate-fade-in">
            {/* Success notification banner */}
            <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
                <Check className="w-4 h-4" />
                <span>Employee Ready for Calling!</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-white font-semibold">{createdEmployee.name}</strong> ({createdEmployee.role}) has been added to the system.
                {createdEmployee.emailSent ? (
                  <span className="text-emerald-300 block mt-1 font-semibold">
                    ✉️ Login credentials email notification dispatched to {createdEmployee.email}.
                  </span>
                ) : null}
              </p>
            </div>

            {/* Credential summary box */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-400">Login Email:</span>
                <span className="text-white font-semibold">{createdEmployee.email}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-400">Password:</span>
                <span className="text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {createdEmployee.password}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-400">Role:</span>
                <span className="text-indigo-400 font-bold">{createdEmployee.role}</span>
              </div>
              {createdEmployee.monthlyRevenueTarget && createdEmployee.monthlyRevenueTarget > 0 ? (
                <>
                  <div className="flex items-center justify-between py-1 border-t border-slate-800/80">
                    <span className="text-slate-400">Monthly Target:</span>
                    <span className="text-emerald-400 font-bold">₹{createdEmployee.monthlyRevenueTarget.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-400">Daily Calls:</span>
                    <span className="text-blue-400 font-bold">{createdEmployee.dailyCallTarget || 50} calls/day</span>
                  </div>
                </>
              ) : null}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={shareViaWhatsApp}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Credentials on WhatsApp</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={copyCredentials}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition-all cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Details</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
                >
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-400 animate-ping"></span>
                <span>{error}</span>
              </div>
            )}

            {/* Photo Upload */}
            <div className="flex items-center gap-4 p-3 bg-slate-900/60 rounded-xl border border-slate-800">
              <div className="relative group">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-slate-800 border-2 border-indigo-500/40 flex items-center justify-center text-slate-400">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-6 h-6 text-indigo-400" />
                  )}
                </div>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-500 text-white rounded-full p-1 shadow transition-colors cursor-pointer"
                    title="Remove Photo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="flex-1">
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Employee Photo (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-medium border border-indigo-500/30 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>
                  <span className="text-[11px] text-slate-500">JPG, PNG (Auto-compressed)</span>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  accept="image/*"
                  className="hidden"
                />
              </div>
            </div>

            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Employee Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pooja Sharma"
                required
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Login Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-400" />
                Login Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. pooja@radar.com"
                required
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>

            {/* Login Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-400" />
                Login Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="e.g. pooja123"
                  required
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-4 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-slate-500">
                This password will be visible to Admin so you can share it with the employee.
              </p>
            </div>

            {/* Role Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                Assign Role / Permissions
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'CALLER' | 'MANAGER')}
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="CALLER">📞 CALLER (Calling Agent - Calling Queue & Logs)</option>
                <option value="MANAGER">👔 MANAGER (Operations Manager - Lead Assign & Monitoring)</option>
              </select>
            </div>

            {/* Caller Target & Salary Configuration */}
            {role === 'CALLER' && (
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-950/40 via-purple-950/20 to-slate-900 border border-indigo-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                    <Target className="w-4 h-4 text-indigo-400" />
                    <span>Caller Targets & Salary (Performance Metrics)</span>
                  </div>
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-medium">
                    Target Rule: {targetMultiplier}x of Salary
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Monthly Salary */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                      <IndianRupee className="w-3 h-3 text-emerald-400" />
                      Monthly Salary (Base Salary ₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={monthlySalary}
                      onChange={(e) => handleSalaryChange(e.target.value)}
                      placeholder="e.g. 15000"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>

                  {/* Target Multiplier (1x to 5x with 0.5 steps + Custom) */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                      <Target className="w-3 h-3 text-purple-400" />
                      Target Multiplier (Salary Multiplier)
                    </label>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].includes(targetMultiplier) ? targetMultiplier : 'CUSTOM'}
                        onChange={(e) => {
                          if (e.target.value === 'CUSTOM') {
                            setIsCustomMultiplier(true);
                          } else {
                            setIsCustomMultiplier(false);
                            handleMultiplierChange(parseFloat(e.target.value));
                          }
                        }}
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                      >
                        <option value={1}>1x (1x Multiplier)</option>
                        <option value={1.5}>1.5x (1.5x Multiplier)</option>
                        <option value={2}>2x (2x Multiplier)</option>
                        <option value={2.5}>2.5x (2.5x Multiplier)</option>
                        <option value={3}>3x (3x Multiplier)</option>
                        <option value={3.5}>3.5x (3.5x Multiplier)</option>
                        <option value={4}>4x (4x Multiplier)</option>
                        <option value={4.5}>4.5x (4.5x Multiplier)</option>
                        <option value={5}>5x (5x Multiplier - Standard)</option>
                        <option value="CUSTOM">✏️ Custom Multiplier...</option>
                      </select>

                      {(isCustomMultiplier || ![1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].includes(targetMultiplier)) && (
                        <div className="relative w-24 shrink-0">
                          <input
                            type="number"
                            step="0.1"
                            min="0.5"
                            max="100"
                            value={targetMultiplier}
                            onChange={(e) => handleMultiplierChange(parseFloat(e.target.value) || 0)}
                            placeholder="e.g. 2.5"
                            className="w-full bg-slate-900 border border-purple-500 text-purple-300 font-bold font-mono rounded-lg px-2 py-2 text-xs text-right pr-5 focus:outline-none focus:ring-2 focus:ring-purple-500"
                          />
                          <span className="absolute right-1.5 top-2 text-xs text-purple-400 font-bold pointer-events-none">x</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Monthly Revenue Target */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                      <IndianRupee className="w-3 h-3 text-amber-400" />
                      Monthly Revenue Target (Expected Revenue ₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={monthlyRevenueTarget}
                      onChange={(e) => handleRevenueTargetChange(e.target.value)}
                      placeholder="e.g. 75000"
                      className="w-full bg-slate-900 border border-amber-500/40 text-amber-300 rounded-lg px-3 py-2 text-xs font-bold font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  {/* Daily Call Target */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                      <PhoneCall className="w-3 h-3 text-blue-400" />
                      Daily Call Target (Outbound Calls)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={dailyCallTarget}
                      onChange={(e) => setDailyCallTarget(Number(e.target.value))}
                      placeholder="e.g. 50"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Checkbox: Send Email with credentials */}
            <div className="pt-1">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/20 cursor-pointer hover:bg-indigo-950/30 transition-colors">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <div className="text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <Send className="w-3 h-3 text-indigo-400" />
                    Send Welcome Email with Login Credentials
                  </span>
                  <p className="text-[11px] text-slate-400 font-normal">
                    Automatically sends portal link, email & password to employee inbox.
                  </p>
                </div>
              </label>
            </div>

            {/* Form Buttons */}
            <div className="pt-3 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/25 flex items-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <span>Add Employee</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
