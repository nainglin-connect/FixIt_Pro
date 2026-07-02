import React, { useState } from 'react';
import { Search, Loader2, Clock, CheckCircle, Package } from 'lucide-react';
import { format } from 'date-fns';
import { RepairJob, RepairStatus } from '../types';
import { clsx } from 'clsx';
import { useSettings } from '../context/SettingsContext';
import Logo from './Logo';

const STATUS_CONFIG: Record<RepairStatus, { label: string; icon: any; color: string; bg: string }> = {
  PENDING: { label: 'Pending', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
  REPAIRING: { label: 'Repairing', icon: Logo, color: 'text-blue-600', bg: 'bg-blue-50' },
  COMPLETED: { label: 'Completed', icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  DELIVERED: { label: 'Delivered', icon: Package, color: 'text-neutral-600', bg: 'bg-neutral-50' },
};

export default function StatusSearch() {
  const [jobId, setJobId] = useState('');
  const [repair, setRepair] = useState<RepairJob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { settings } = useSettings();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId.trim()) return;

    setLoading(true);
    setError('');
    setRepair(null);

    try {
      const response = await fetch(`/api/repairs/${jobId.toUpperCase()}`);
      if (response.ok) {
        const data = await response.json();
        setRepair(data);
      } else {
        setError('Job ID not found. Please check and try again.');
      }
    } catch (err) {
      setError('An error occurred. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-12 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-neutral-900 text-white shadow-xl overflow-hidden">
          <Logo size={60} />
        </div>
        <h1 className="text-4xl font-black tracking-tight text-neutral-900 sm:text-5xl">Track Your Repair</h1>
        <p className="mt-4 text-lg text-neutral-500">at {settings.shopName}</p>
      </div>

      <form onSubmit={handleSearch} className="relative mb-12">
        <input
          type="text"
          value={jobId}
          onChange={(e) => setJobId(e.target.value)}
          placeholder="Enter Job ID (e.g., REP-1234)"
          className="h-16 w-full rounded-2xl border border-neutral-200 bg-white px-6 py-4 pr-16 text-lg font-medium shadow-sm transition-all focus:border-neutral-900 focus:outline-none focus:ring-4 focus:ring-neutral-900/5"
        />
        <button
          type="submit"
          disabled={loading}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-900 text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : <Search size={20} />}
        </button>
      </form>

      {error && (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-center text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {repair && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Current Status</p>
                <div className={clsx(
                  "mt-2 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold",
                  STATUS_CONFIG[repair.status].bg,
                  STATUS_CONFIG[repair.status].color
                )}>
                  {React.createElement(STATUS_CONFIG[repair.status].icon, { size: 16 })}
                  {STATUS_CONFIG[repair.status].label}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Job ID</p>
                <p className="text-xl font-bold text-neutral-900">{repair.id}</p>
              </div>
            </div>

            <div className="space-y-6 border-t border-neutral-100 pt-8">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-bold text-neutral-400">Customer</p>
                  <p className="font-semibold">{repair.customerName}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-neutral-400">Device</p>
                  <p className="font-semibold">{repair.deviceName} {repair.deviceModel}</p>
                  <p className="text-xs text-neutral-500">{repair.deviceType}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-neutral-400">Last Updated</p>
                <p className="text-sm font-medium text-neutral-600">
                  {format(new Date(repair.updatedAt), 'PPP p')}
                </p>
              </div>
            </div>

            <div className="mt-12">
              <div className="relative flex justify-between">
                <div className="absolute left-0 top-1/2 h-0.5 w-full -translate-y-1/2 bg-neutral-100" />
                {Object.keys(STATUS_CONFIG).map((status, idx) => {
                  const isPast = Object.keys(STATUS_CONFIG).indexOf(repair.status) >= idx;
                  return (
                    <div key={status} className="relative z-10 flex flex-col items-center gap-2">
                      <div className={clsx(
                        "flex h-8 w-8 items-center justify-center rounded-full border-4 border-white transition-colors duration-500",
                        isPast ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-400"
                      )}>
                        {isPast ? <CheckCircle size={14} /> : <div className="h-2 w-2 rounded-full bg-current" />}
                      </div>
                      <span className={clsx(
                        "text-[10px] font-bold uppercase tracking-wider",
                        isPast ? "text-neutral-900" : "text-neutral-400"
                      )}>
                        {status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
