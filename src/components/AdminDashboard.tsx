import React, { useEffect, useState, useRef } from 'react';
import { format } from 'date-fns';
import { RepairJob, RepairStatus } from '../types';
import { Search, Filter, MoreVertical, Clock, Wrench, CheckCircle, Package, Edit2, Trash2, X, Settings as SettingsIcon, Save, Upload, Image as ImageIcon, Loader2, TrendingUp, DollarSign, Users, Download, Plus, Minus, AlertTriangle, Printer, ExternalLink } from 'lucide-react';
import { clsx } from 'clsx';
import { useSettings } from '../context/SettingsContext';
import { supabase, isConfigured } from '../lib/supabase';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import * as XLSX from 'xlsx';

const STATUS_OPTIONS: RepairStatus[] = ['PENDING', 'REPAIRING', 'COMPLETED', 'DELIVERED'];

const STATUS_STYLES: Record<RepairStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-100',
  REPAIRING: 'bg-blue-50 text-blue-700 border-blue-100',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  DELIVERED: 'bg-neutral-50 text-neutral-700 border-neutral-100',
};

export default function AdminDashboard() {
  const [repairs, setRepairs] = useState<RepairJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'jobs' | 'stats' | 'inventory' | 'settings'>('jobs');
  
  const { settings, updateSettings } = useSettings();
  const [shopName, setShopName] = useState(settings.shopName);
  const [shopLogo, setShopLogo] = useState(settings.shopLogo);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingRepair, setIsSavingRepair] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stats State
  const [stats, setStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Inventory State
  const [inventory, setInventory] = useState<any[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  
  useEffect(() => {
    setShopName(settings.shopName);
    setShopLogo(settings.shopLogo);
  }, [settings]);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchInventory = async () => {
    try {
      const response = await fetch('/api/inventory');
      if (response.ok) {
        const data = await response.json();
        setInventory(data);
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setInventoryLoading(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isConfigured) return;

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `logo-${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError, data } = await supabase.storage
        .from('logos')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('logos')
        .getPublicUrl(filePath);

      setShopLogo(publicUrl);
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      alert('Failed to upload logo. Make sure you have created a public "logos" bucket in Supabase Storage.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await updateSettings({ shopName, shopLogo });
      alert('Settings updated successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings. Please check your Supabase connection.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const exportToExcel = () => {
    const dataToExport = repairs.map(r => ({
      'Job ID': r.id,
      'Customer Name': r.customerName,
      'Phone': r.customerPhone,
      'Device': `${r.deviceName} ${r.deviceModel}`,
      'Type': r.deviceType,
      'Serial Number': r.serialNumber,
      'Status': r.status,
      'Estimated Price': r.estimatedPrice,
      'Created At': format(new Date(r.createdAt), 'yyyy-MM-dd HH:mm:ss'),
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Repairs');
    XLSX.writeFile(workbook, `Repairs_Export_${format(new Date(), 'yyyyMMdd')}.xlsx`);
  };
  const [editingRepair, setEditingRepair] = useState<RepairJob | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  // Delete Confirmation State
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Delivery Modal State
  const [isDeliveredModalOpen, setIsDeliveredModalOpen] = useState(false);
  const [selectedJobForDelivery, setSelectedJobForDelivery] = useState<RepairJob | null>(null);
  const [deliveryPrice, setDeliveryPrice] = useState<string>('');
  const [isSavingDelivery, setIsSavingDelivery] = useState(false);

  const fetchRepairs = async () => {
    try {
      const response = await fetch('/api/repairs');
      if (response.ok) {
        const data = await response.json();
        setRepairs(data);
      }
    } catch (error) {
      console.error('Error fetching repairs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepairs();
    fetchStats();
    fetchInventory();
  }, []);

  useEffect(() => {
    if (activeTab === 'stats') fetchStats();
    if (activeTab === 'inventory') fetchInventory();
    if (activeTab === 'jobs') fetchRepairs();
  }, [activeTab]);

  const handleStatusUpdate = async (id: string, newStatus: RepairStatus) => {
    if (newStatus === 'DELIVERED') {
      const job = repairs.find(r => r.id === id);
      if (job) {
        setSelectedJobForDelivery(job);
        setDeliveryPrice(job.estimatedPrice.toString());
        setIsDeliveredModalOpen(true);
      }
      return;
    }
    
    setUpdatingId(id);
    try {
      const response = await fetch(`/api/repairs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        const updated = await response.json();
        setRepairs(repairs.map(r => r.id === id ? { ...r, status: newStatus, updatedAt: new Date().toISOString(), ...updated } : r));
        if (updated._warning) alert(updated._warning);
      } else {
        const errorData = await response.json();
        alert(`Error: ${errorData.error || 'Failed to update status'}`);
      }
    } catch (error: any) {
      console.error('Error updating status:', error);
      alert(`Network error: ${error.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRepair) return;

    setIsSavingRepair(true);
    try {
      const response = await fetch(`/api/repairs/${editingRepair.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingRepair),
      });

      if (response.ok) {
        const updated = await response.json();
        // Update the repairs list with the new data from server
        setRepairs(prev => prev.map(r => r.id === updated.id ? updated : r));
        setIsEditModalOpen(false);
        setEditingRepair(null);
        
        if (updated._warning) {
          alert(updated._warning);
        } else {
          alert('Repair job updated successfully!');
        }
        
        // Refresh stats if needed
        fetchStats();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update repair job');
      }
    } catch (error: any) {
      console.error('Error editing repair:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setIsSavingRepair(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;

    try {
      const response = await fetch(`/api/repairs/${deletingId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setRepairs(repairs.filter(r => r.id !== deletingId));
        setIsDeleteModalOpen(false);
        setDeletingId(null);
      }
    } catch (error) {
      console.error('Error deleting repair:', error);
    }
  };

  const handleDeliverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobForDelivery) return;

    const finalAmount = parseFloat(deliveryPrice);
    if (isNaN(finalAmount)) {
      alert('Please enter a valid number for the final price.');
      return;
    }

    setIsSavingDelivery(true);
    try {
      const response = await fetch(`/api/repairs/${selectedJobForDelivery.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: 'DELIVERED', 
          finalPrice: finalAmount 
        }),
      });

      if (response.ok) {
        const updated = await response.json();
        // Update local state properly
        setRepairs(prev => prev.map(r => r.id === updated.id ? { ...r, ...updated } : r));
        setIsDeliveredModalOpen(false);
        setSelectedJobForDelivery(null);
        
        if (updated._warning) {
          alert(updated._warning);
        } else {
          alert('Status updated to DELIVERED with final price!');
        }
        
        fetchStats();
      } else {
        const errorData = await response.json();
        alert(`Error: ${errorData.error || 'Failed to update delivery'}`);
      }
    } catch (error: any) {
      console.error('Error updating delivery:', error);
      alert(`Network error: ${error.message}`);
    } finally {
      setIsSavingDelivery(false);
    }
  };

  const filteredRepairs = repairs.filter(r => 
    r.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.deviceModel.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Admin Dashboard</h1>
          <p className="mt-1 text-neutral-500">Manage repair jobs and shop configuration.</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-neutral-100 p-1">
          {[
            { id: 'jobs', label: 'Jobs', icon: Wrench },
            { id: 'stats', label: 'Stats', icon: TrendingUp },
            { id: 'inventory', label: 'Inventory', icon: Package },
            { id: 'settings', label: 'Settings', icon: SettingsIcon },
          ].map((tab) => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={clsx(
                "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all",
                activeTab === tab.id 
                  ? "bg-white text-neutral-900 shadow-sm" 
                  : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Pending Jobs', value: stats?.pending || 0, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
              { label: 'Repairing', value: stats?.repairing || 0, icon: Wrench, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: "Today's Revenue", value: `$${(stats?.todayRevenue || 0).toFixed(2)}`, icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Total Revenue', value: `$${(stats?.totalRevenue || 0).toFixed(2)}`, icon: TrendingUp, color: 'text-neutral-900', bg: 'bg-neutral-100' },
            ].map((stat, i) => (
              <div key={i} className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className={clsx("flex h-12 w-12 items-center justify-center rounded-xl", stat.bg, stat.color)}>
                    <stat.icon size={24} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">{stat.label}</p>
                    <p className="text-2xl font-black">{stat.value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <h3 className="mb-6 text-sm font-bold uppercase tracking-widest text-neutral-400">Job Status Distribution</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats?.statusDistribution || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {stats?.statusDistribution?.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={['#f59e0b', '#3b82f6', '#10b981', '#737373'][index % 4]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <h3 className="mb-6 text-sm font-bold uppercase tracking-widest text-neutral-400">Revenue Overview</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[{ name: 'Today', value: stats?.todayRevenue }, { name: 'Total', value: stats?.totalRevenue }]}>
                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                    <Tooltip cursor={{fill: 'transparent'}} />
                    <Bar dataKey="value" fill="#171717" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'jobs' ? (
        <>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
                <input
                  type="text"
                  placeholder="Search by ID, Customer, or Device..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-12 w-full rounded-xl bg-transparent pl-12 pr-4 text-sm focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 pr-4 text-sm font-medium text-neutral-500">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                {repairs.length} Total Jobs
              </div>
            </div>
            <button
              onClick={exportToExcel}
              className="flex items-center justify-center gap-2 rounded-2xl border border-neutral-200 bg-white px-6 py-4 text-sm font-bold transition-all hover:bg-neutral-50"
            >
              <Download size={18} />
              Export Excel
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-100 bg-neutral-50/50 text-xs font-bold uppercase tracking-wider text-neutral-400">
                    <th className="px-6 py-4">Job ID</th>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Device</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">Loading repairs...</td>
                    </tr>
                  ) : filteredRepairs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">No repair jobs found.</td>
                    </tr>
                  ) : (
                    filteredRepairs.map((repair) => (
                      <tr key={repair.id} className="group transition-colors hover:bg-neutral-50/50">
                        <td className="px-6 py-4 font-bold text-neutral-900">{repair.id}</td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-neutral-900">{repair.customerName}</p>
                          <p className="text-xs text-neutral-500">{repair.customerPhone}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-neutral-900">{repair.deviceName} {repair.deviceModel}</p>
                          <p className="text-xs text-neutral-400">{repair.deviceType} | S/N: {repair.serialNumber}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className={clsx(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider",
                            STATUS_STYLES[repair.status]
                          )}>
                            {repair.status}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <select
                              disabled={updatingId === repair.id}
                              value={repair.status}
                              onChange={(e) => handleStatusUpdate(repair.id, e.target.value as RepairStatus)}
                              className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-semibold focus:border-neutral-900 focus:outline-none disabled:opacity-50"
                            >
                              {STATUS_OPTIONS.map(opt => (
                                <option key={opt} value={opt}>{opt}</option>
                              ))}
                            </select>
                            <a 
                              href={`/voucher/${repair.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-neutral-400 hover:text-neutral-900 transition-colors"
                              title="Print Voucher"
                            >
                              <Printer size={16} />
                            </a>
                            <button 
                              onClick={() => {
                                setEditingRepair(repair);
                                setIsEditModalOpen(true);
                              }}
                              className="text-neutral-400 hover:text-neutral-900 transition-colors"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button 
                              onClick={() => {
                                setDeletingId(repair.id);
                                setIsDeleteModalOpen(true);
                              }}
                              className="text-neutral-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : activeTab === 'inventory' ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Inventory Management</h2>
            <button
              onClick={() => {
                setEditingItem(null);
                setIsInventoryModalOpen(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2 text-sm font-bold text-white transition-all hover:bg-neutral-800"
            >
              <Plus size={18} />
              Add Item
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-100 bg-neutral-50/50 text-xs font-bold uppercase tracking-wider text-neutral-400">
                    <th className="px-6 py-4">Item Name</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Stock</th>
                    <th className="px-6 py-4">Price</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {inventoryLoading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">Loading inventory...</td>
                    </tr>
                  ) : inventory.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">No items in inventory.</td>
                    </tr>
                  ) : (
                    inventory.map((item) => (
                      <tr key={item.id} className="group transition-colors hover:bg-neutral-50/50">
                        <td className="px-6 py-4 font-bold text-neutral-900">{item.name}</td>
                        <td className="px-6 py-4 text-neutral-500">{item.category}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className={clsx(
                              "font-bold",
                              item.quantity <= item.min_stock ? "text-red-500" : "text-neutral-900"
                            )}>
                              {item.quantity}
                            </span>
                            {item.quantity <= item.min_stock && <AlertTriangle size={14} className="text-red-500" />}
                          </div>
                        </td>
                        <td className="px-6 py-4 font-medium text-neutral-900">${item.price.toFixed(2)}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <button 
                              onClick={() => {
                                setEditingItem(item);
                                setIsInventoryModalOpen(true);
                              }}
                              className="text-neutral-400 hover:text-neutral-900 transition-colors"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button 
                              onClick={async () => {
                                if (confirm('Delete this item?')) {
                                  await fetch(`/api/inventory/${item.id}`, { method: 'DELETE' });
                                  fetchInventory();
                                }
                              }}
                              className="text-neutral-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-900 text-white">
                <SettingsIcon size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold">Shop Configuration</h2>
                <p className="text-sm text-neutral-500">Update your shop name and logo.</p>
              </div>
            </div>

            <form onSubmit={handleSettingsSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-neutral-700">Shop Name</label>
                <input 
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  placeholder="e.g. FixIt Pro"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-neutral-700">Shop Logo</label>
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-neutral-200 bg-neutral-50 overflow-hidden">
                    {shopLogo && (shopLogo.startsWith('http') || shopLogo.startsWith('data:image')) ? (
                      <img src={shopLogo} alt="Preview" className="h-full w-full object-contain" />
                    ) : (
                      <ImageIcon className="text-neutral-300" size={48} />
                    )}
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-bold hover:bg-neutral-50 disabled:opacity-50"
                      >
                        {isUploading ? <Loader2 className="animate-spin" size={14} /> : <Upload size={14} />}
                        Upload Image
                      </button>
                      <input 
                        type="file"
                        ref={fileInputRef}
                        onChange={handleLogoUpload}
                        accept="image/*"
                        className="hidden"
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase text-neutral-400">Or use Icon Name / URL</p>
                      <input 
                        value={shopLogo}
                        onChange={(e) => setShopLogo(e.target.value)}
                        className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                        placeholder="e.g. Wrench, Smartphone, or https://..."
                      />
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-neutral-400 italic">Tip: You can upload your own logo or use Lucide icon names like Wrench, Smartphone, Laptop.</p>
              </div>

              <div className="pt-4">
                <button 
                  type="submit"
                  disabled={isSavingSettings}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 py-4 text-sm font-bold text-white hover:bg-neutral-800 disabled:opacity-50"
                >
                  <Save size={18} />
                  {isSavingSettings ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && editingRepair && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-lg rounded-2xl bg-white p-8 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">Edit Repair Job - {editingRepair.id}</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="text-neutral-400 hover:text-neutral-900">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Customer Name</label>
                  <input 
                    required
                    value={editingRepair.customerName || ''}
                    onChange={(e) => setEditingRepair({...editingRepair, customerName: e.target.value})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Phone</label>
                  <input 
                    required
                    value={editingRepair.customerPhone || ''}
                    onChange={(e) => setEditingRepair({...editingRepair, customerPhone: e.target.value})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Type</label>
                  <select 
                    value={editingRepair.deviceType || 'Laptop'}
                    onChange={(e) => setEditingRepair({...editingRepair, deviceType: e.target.value})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  >
                    <option value="Laptop">Laptop</option>
                    <option value="Desktop">Desktop</option>
                    <option value="Smartphone">Smartphone</option>
                    <option value="Tablet">Tablet</option>
                    <option value="Printer">Printer</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Name</label>
                  <input 
                    required
                    value={editingRepair.deviceName || ''}
                    onChange={(e) => setEditingRepair({...editingRepair, deviceName: e.target.value})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Model</label>
                  <input 
                    required
                    value={editingRepair.deviceModel || ''}
                    onChange={(e) => setEditingRepair({...editingRepair, deviceModel: e.target.value})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-neutral-400">Serial Number</label>
                <input 
                  required
                  value={editingRepair.serialNumber || ''}
                  onChange={(e) => setEditingRepair({...editingRepair, serialNumber: e.target.value})}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-neutral-400">Issue Description</label>
                <textarea 
                  required
                  rows={3}
                  value={editingRepair.issueDescription || ''}
                  onChange={(e) => setEditingRepair({...editingRepair, issueDescription: e.target.value})}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Accessories</label>
                  <input 
                    value={editingRepair.accessories || ''}
                    onChange={(e) => setEditingRepair({...editingRepair, accessories: e.target.value})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Condition</label>
                  <input 
                    value={editingRepair.condition || ''}
                    onChange={(e) => setEditingRepair({...editingRepair, condition: e.target.value})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-neutral-400">Technician Notes (Internal)</label>
                <textarea 
                  rows={2}
                  value={editingRepair.technicianNotes || ''}
                  onChange={(e) => setEditingRepair({...editingRepair, technicianNotes: e.target.value})}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  placeholder="Internal notes for technicians..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Estimated Price ($)</label>
                  <input 
                    required
                    type="number"
                    step="0.01"
                    value={editingRepair.estimatedPrice || 0}
                    onChange={(e) => setEditingRepair({...editingRepair, estimatedPrice: parseFloat(e.target.value)})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Status</label>
                  <select 
                    value={editingRepair.status || 'PENDING'}
                    onChange={(e) => setEditingRepair({...editingRepair, status: e.target.value as RepairStatus})}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none"
                  >
                    {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
              </div>
              <div className="mt-8 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 rounded-xl border border-neutral-200 py-3 text-sm font-bold hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSavingRepair}
                  className="flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-900 py-3 text-sm font-bold text-white hover:bg-neutral-800 disabled:opacity-50"
                >
                  {isSavingRepair ? (
                    <>
                      <Loader2 className="mr-2 inline-block animate-spin" size={16} />
                      Saving...
                    </>
                  ) : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={24} />
            </div>
            <h2 className="text-xl font-bold">Delete Repair Job?</h2>
            <p className="mt-2 text-sm text-neutral-500">This action cannot be undone. Are you sure you want to delete job {deletingId}?</p>
            <div className="mt-8 flex gap-3">
              <button 
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 rounded-xl border border-neutral-200 py-3 text-sm font-bold hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteConfirm}
                className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inventory Modal */}
      {isInventoryModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">{editingItem ? 'Edit Item' : 'Add New Item'}</h2>
              <button onClick={() => setIsInventoryModalOpen(false)} className="text-neutral-400 hover:text-neutral-900">
                <X size={24} />
              </button>
            </div>
            <form 
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const item = Object.fromEntries(formData.entries());
                const method = editingItem ? 'PUT' : 'POST';
                const url = editingItem ? `/api/inventory/${editingItem.id}` : '/api/inventory';
                
                await fetch(url, {
                  method,
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    ...item,
                    quantity: parseInt(item.quantity as string),
                    min_stock: parseInt(item.min_stock as string),
                    price: parseFloat(item.price as string),
                  }),
                });
                setIsInventoryModalOpen(false);
                fetchInventory();
              }} 
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-neutral-400">Item Name</label>
                <input name="name" defaultValue={editingItem?.name} required className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-neutral-400">Category</label>
                <input name="category" defaultValue={editingItem?.category} className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Quantity</label>
                  <input name="quantity" type="number" defaultValue={editingItem?.quantity || 0} required className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-neutral-400">Min Stock Alert</label>
                  <input name="min_stock" type="number" defaultValue={editingItem?.min_stock || 5} required className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-neutral-400">Price ($)</label>
                <input name="price" type="number" step="0.01" defaultValue={editingItem?.price || 0} required className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm transition-all focus:border-neutral-900 focus:bg-white focus:outline-none" />
              </div>
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setIsInventoryModalOpen(false)} className="flex-1 rounded-xl border border-neutral-200 py-3 text-sm font-bold">Cancel</button>
                <button type="submit" className="flex-1 rounded-xl bg-neutral-900 py-3 text-sm font-bold text-white hover:bg-neutral-800">Save Item</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delivered Modal */}
      {isDeliveredModalOpen && selectedJobForDelivery && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold">Mark as Delivered</h3>
              <button onClick={() => setIsDeliveredModalOpen(false)} className="text-neutral-400 hover:text-neutral-900">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleDeliverySubmit} className="space-y-6">
              <div className="rounded-2xl bg-neutral-50 p-4">
                <p className="text-sm font-medium text-neutral-500">Customer: <span className="text-neutral-900">{selectedJobForDelivery.customerName}</span></p>
                <p className="text-sm font-medium text-neutral-500">Device: <span className="text-neutral-900">{selectedJobForDelivery.deviceName} {selectedJobForDelivery.deviceModel}</span></p>
                <p className="text-sm font-medium text-neutral-500">Estimated: <span className="text-neutral-900">${selectedJobForDelivery.estimatedPrice.toFixed(2)}</span></p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-neutral-400">Final Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={deliveryPrice}
                  onChange={(e) => setDeliveryPrice(e.target.value)}
                  className="h-12 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-sm focus:border-neutral-900 focus:outline-none"
                  placeholder="Enter final amount..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsDeliveredModalOpen(false)}
                  className="flex-1 rounded-xl border border-neutral-200 py-3 text-sm font-bold hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSavingDelivery}
                  className="flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-900 py-3 text-sm font-bold text-white hover:bg-neutral-800 disabled:opacity-50"
                >
                  {isSavingDelivery ? <Loader2 className="animate-spin" size={16} /> : 'Confirm & Delivery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
