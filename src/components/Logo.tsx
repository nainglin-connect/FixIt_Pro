import React from 'react';
import * as Icons from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

interface LogoProps {
  size?: number;
  className?: string;
}

export default function Logo({ size = 24, className = "" }: LogoProps) {
  const { settings } = useSettings();
  const shopLogo = settings?.shopLogo || 'Wrench';

  // Check if shopLogo is a URL or an icon name
  const isUrl = typeof shopLogo === 'string' && (shopLogo.startsWith('http') || shopLogo.startsWith('data:image'));

  if (isUrl) {
    return (
      <img 
        src={shopLogo} 
        alt="Shop Logo" 
        className={`h-full w-full object-contain ${className}`}
        referrerPolicy="no-referrer"
      />
    );
  }

  // Fallback to Icon
  const IconComponent = (Icons as any)[shopLogo] || Icons.Wrench;
  return <IconComponent size={size} className={className} />;
}
