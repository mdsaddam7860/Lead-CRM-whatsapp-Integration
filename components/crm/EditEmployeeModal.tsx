'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  UserCheck,
  Mail,
  Lock,
  Shield,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Camera,
  Trash2,
  IndianRupee,
  Target,
  PhoneCall,
} from 'lucide-react';
import { toast } from '@/lib/toast';

export interface EditEmployeeModalProps {
  isOpen: boolean;
  member: {
    id: number;
    name: string;
    email: string;
    role: 'OWNER' | 'MANAGER' | 'CALLER';
    status: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED' | 'SUSPENDED';
    plain_password?: string;
    avatar_url?: string | null;
    monthly_salary?: number;
    target_multiplier?: number;
    monthly_revenue_target?: number;
    daily_call_target?: number;
  } | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const EditEmployeeModal: React.FC<EditEmployeeModalProps> = ({
  isOpen,
  member,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'CALLER' | 'MANAGER'>('CALLER');
  const [status, setStatus] = useState<string>('ACTIVE');
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [monthlySalary, setMonthlySalary] = useState<string>('');
  const [targetMultiplier, setTargetMultiplier] = useState<number>(5);
  const [isCustomMultiplier, setIsCustomMultiplier] = useState<boolean>(false);
  const [monthlyRevenueTarget, setMonthlyRevenueTarget] = useState<string>('');
  const [dailyCallTarget, setDailyCallTarget] = useState<number>(50);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (member) {
      setName(member.name || '');
      setEmail(member.email || '');
      setPassword(member.plain_password || '');
      setRole(member.role === 'MANAGER' ? 'MANAGER' : 'CALLER');
      setStatus(member.status === 'DEACTIVATED' || member.status === 'SUSPENDED' ? 'DEACTIVATED' : 'ACTIVE');
      setAvatarUrl(member.avatar_url || '');
      setMonthlySalary(member.monthly_salary ? String(member.monthly_salary) : '');
      const mult = Number(member.target_multiplier) || 5;
      setTargetMultiplier(mult);
      setIsCustomMultiplier(![1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 10].includes(mult));
      setMonthlyRevenueTarget(member.monthly_revenue_target ? String(member.monthly_revenue_target) : '');
      setDailyCallTarget(member.daily_call_target || 50);
      setError(null);
    }
  }, [member]);

  if (!isOpen || !member) return null;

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError('Name and Email are required.');
      return;
    }

    setIsLoading(true);
    setError(null);

    const salNum = parseFloat(monthlySalary) || 0;
    const revTargetNum = parseFloat(monthlyRevenueTarget) || (salNum * targetMultiplier);

    try {
      const res = await fetch('/api/crm/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: member.id,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim() || undefined,
          role,
          status,
          avatar_url: avatarUrl || null,
          monthly_salary: salNum,
          target_multiplier: targetMultiplier,
          monthly_revenue_target: revTargetNum,
          daily_call_target: Number(dailyCallTarget) || 50,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(`Staff member "${name.trim()}" updated successfully!`, 'Update Complete');
        onSuccess();
      } else {
        setError(data.error || 'Failed to update employee details.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred. Please retry.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950/20 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Edit Staff Member</h3>
              <p className="text-xs text-slate-400">Update credentials, role permissions, and status</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Photo Upload */}
          <div className="flex items-center gap-4 p-3 bg-slate-950 rounded-xl border border-slate-800">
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
                Employee Photo 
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
            <label className="text-slate-300 font-semibold block">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors text-xs"
            />
          </div>

          {/* Login Email */}
          <div className="space-y-1.5">
            <label className="text-slate-300 font-semibold flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>Login Email Address *</span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. rahul@company.com"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors text-xs"
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-300 font-semibold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Password</span>
              </label>
              <span className="text-[10px] text-slate-500">Edit or leave existing</span>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3.5 pr-10 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Role & Status Grid */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            {/* Role */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-semibold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                <span>Role</span>
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                disabled={member.role === 'OWNER'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors text-xs disabled:opacity-50"
              >
                <option value="CALLER">Caller (Telecaller Agent)</option>
                <option value="MANAGER">Manager (Operations Supervisor)</option>
              </select>
            </div>

            {/* Status */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-semibold block">Account Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={member.role === 'OWNER'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors text-xs disabled:opacity-50"
              >
                <option value="ACTIVE">🟢 Active</option>
                <option value="DEACTIVATED">🔴 Suspended / Inactive</option>
              </select>
            </div>
          </div>

          {/* Caller Target & Salary Configuration */}
          {role === 'CALLER' && (
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-950/40 via-purple-950/20 to-slate-950 border border-indigo-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                  <Target className="w-4 h-4 text-indigo-400" />
                  <span>Caller Targets & Salary</span>
                </div>
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-medium">
                  Rule: {targetMultiplier}x of Salary
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Monthly Salary */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    <IndianRupee className="w-3 h-3 text-emerald-400" />
                    Monthly Salary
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
                    Target Multiplier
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
                    Monthly Revenue Target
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
                    Daily Call Target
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

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all active:scale-95 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditEmployeeModal;
