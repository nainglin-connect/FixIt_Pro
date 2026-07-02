import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Printer, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { RepairJob } from '../types';
import { useSettings } from '../context/SettingsContext';
import Logo from './Logo';

export default function Voucher() {
  const { id } = useParams();
  const [repair, setRepair] = useState<RepairJob | null>(null);
  const [loading, setLoading] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);
  const { settings } = useSettings();

  const handlePrint = () => {
    const printContent = contentRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow pop-ups to print the voucher.');
      return;
    }

    // Get all styles from the current document
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(style => style.outerHTML)
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Voucher-${id}</title>
          ${styles}
          <style>
            @media print {
              body { background: white !important; padding: 20px !important; }
              .print\\:hidden { display: none !important; }
            }
            body { font-family: sans-serif; padding: 40px; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  useEffect(() => {
    const fetchRepair = async () => {
      try {
        const response = await fetch(`/api/repairs/${id}`);
        if (response.ok) {
          const data = await response.json();
          setRepair(data);
        }
      } catch (error) {
        console.error('Error fetching repair:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchRepair();
  }, [id]);

  if (loading) return <div className="flex h-64 items-center justify-center">Loading...</div>;
  if (!repair) return <div className="text-center py-12">Repair job not found.</div>;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-center justify-between print:hidden">
        <Link to="/intake" className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900">
          <ArrowLeft size={16} /> Back to Intake
        </Link>
        <button
          type="button"
          onClick={() => handlePrint()}
          className="flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 active:scale-[0.95]"
        >
          <Printer size={16} /> Print Voucher
        </button>
      </div>

      <div ref={contentRef} className="rounded-3xl border border-neutral-200 bg-white p-12 shadow-sm print:border-none print:p-0 print:shadow-none">
        <div className="mb-12 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-2xl font-bold tracking-tight text-neutral-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-900 text-white overflow-hidden">
                <Logo size={32} />
              </div>
              <span>{settings.shopName}</span>
            </div>
            <p className="mt-2 text-sm text-neutral-500">Computer Repair Service Voucher</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Job ID</p>
            <p className="text-3xl font-black text-neutral-900">{repair.id}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-12 border-y border-neutral-100 py-12">
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400">Customer Details</h3>
              <p className="mt-2 text-lg font-semibold">{repair.customerName}</p>
              <p className="text-neutral-500">{repair.customerPhone}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400">Device Details</h3>
              <p className="mt-2 text-lg font-semibold">{repair.deviceType} - {repair.deviceName}</p>
              <p className="text-neutral-500">{repair.deviceModel} (S/N: {repair.serialNumber})</p>
              {repair.accessories && (
                <p className="mt-1 text-xs text-neutral-500 italic">Acc: {repair.accessories}</p>
              )}
              {repair.condition && (
                <p className="mt-1 text-xs text-neutral-500 italic">Cond: {repair.condition}</p>
              )}
            </div>
          </div>
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400">Date Received</h3>
              <p className="mt-2 text-lg font-semibold">{format(new Date(repair.createdAt), 'PPP')}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                {repair.finalPrice ? 'Final Price' : 'Estimated Price'}
              </h3>
              <p className="mt-2 text-2xl font-bold text-neutral-900">
                ${(repair.finalPrice ?? repair.estimatedPrice).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400">Issue Description</h3>
          <div className="mt-4 rounded-2xl bg-neutral-50 p-6">
            <p className="text-neutral-700 leading-relaxed">{repair.issueDescription}</p>
          </div>
        </div>

        <div className="mt-12 flex items-center gap-4 rounded-2xl border border-neutral-100 p-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-sm font-semibold text-neutral-900">Track your repair status online</p>
            <p className="text-xs text-neutral-500">Visit our website and enter your Job ID: <span className="font-bold text-neutral-900">{repair.id}</span></p>
          </div>
        </div>

        <div className="mt-12 hidden text-center text-[10px] text-neutral-400 print:block">
          <p>Thank you for choosing {settings.shopName}. Please bring this voucher when collecting your device.</p>
        </div>
      </div>
    </div>
  );
}
