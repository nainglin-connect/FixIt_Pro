import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, AlertCircle, DollarSign } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export default function IntakeForm() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    deviceType: 'Laptop',
    deviceName: '',
    deviceModel: '',
    serialNumber: '',
    issueDescription: '',
    accessories: '',
    condition: '',
    estimatedPrice: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/repairs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          estimatedPrice: parseFloat(formData.estimatedPrice),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data._warning) {
          alert(data._warning);
        }
        navigate(`/voucher/${data.id}`);
      } else {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create repair job');
      }
    } catch (err: any) {
      console.error('Error creating repair:', err);
      setError(err.message || 'Something went wrong. Please check if Supabase tables are created.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">New Repair Intake</h1>
        <p className="mt-2 text-neutral-500">at {settings.shopName}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm font-medium text-red-600">
            <AlertCircle size={18} />
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
              <User size={16} /> Customer Name
            </label>
            <input
              required
              name="customerName"
              value={formData.customerName}
              onChange={handleChange}
              placeholder="John Doe"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
              Customer Phone
            </label>
            <input
              required
              name="customerPhone"
              value={formData.customerPhone}
              onChange={handleChange}
              placeholder="+1 (555) 000-0000"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
              Device Type
            </label>
            <select
              name="deviceType"
              value={formData.deviceType}
              onChange={handleChange as any}
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
            >
              <option value="Laptop">Laptop</option>
              <option value="Desktop">Desktop</option>
              <option value="Smartphone">Smartphone</option>
              <option value="Tablet">Tablet</option>
              <option value="Printer">Printer</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
              Device Name
            </label>
            <input
              required
              name="deviceName"
              value={formData.deviceName}
              onChange={handleChange}
              placeholder="e.g. MacBook, Surface"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
              Device Model
            </label>
            <input
              required
              name="deviceModel"
              value={formData.deviceModel}
              onChange={handleChange}
              placeholder="e.g. Pro M2, Laptop 4"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
            Serial Number
          </label>
          <input
            required
            name="serialNumber"
            value={formData.serialNumber}
            onChange={handleChange}
            placeholder="SN123456789"
            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-neutral-700">
              Accessories Included
            </label>
            <input
              name="accessories"
              value={formData.accessories}
              onChange={handleChange}
              placeholder="e.g. Charger, Case, Box"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-neutral-700">
              Physical Condition
            </label>
            <input
              name="condition"
              value={formData.condition}
              onChange={handleChange}
              placeholder="e.g. Scratched, Cracked screen"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
            <AlertCircle size={16} /> Issue Description
          </label>
          <textarea
            required
            name="issueDescription"
            value={formData.issueDescription}
            onChange={handleChange}
            rows={4}
            placeholder="Describe the problem in detail..."
            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
            <DollarSign size={16} /> Estimated Price
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400">$</span>
            <input
              required
              type="number"
              step="0.01"
              name="estimatedPrice"
              value={formData.estimatedPrice}
              onChange={handleChange}
              placeholder="0.00"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-3 pl-8 pr-4 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-neutral-900 py-4 text-sm font-bold text-white transition-all hover:bg-neutral-800 active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? 'Processing...' : 'Generate Repair Voucher'}
        </button>
      </form>
    </div>
  );
}
