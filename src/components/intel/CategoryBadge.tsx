import React from 'react';
import {
  AlertTriangle,
  Cpu,
  Crosshair,
  Globe,
  Landmark,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { CATEGORY_META } from '../../services/dataService';
import type { EventCategory } from '../../types/intel';

export const CategoryBadge: React.FC<{ category: EventCategory; size?: 'sm' | 'md' | 'lg' }> = ({
  category,
  size = 'md',
}) => {
  const meta = CATEGORY_META[category];
  const sizeClasses = size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const iconSize = size === 'sm' ? 12 : size === 'lg' ? 18 : 14;

  const renderIcon = () => {
    switch (meta.iconName) {
      case 'crosshair':
        return <Crosshair size={iconSize} style={{ color: meta.color }} />;
      case 'diplomacy':
        return <Globe size={iconSize} style={{ color: meta.color }} />;
      case 'trending':
        return <TrendingUp size={iconSize} style={{ color: meta.color }} />;
      case 'alert':
        return <AlertTriangle size={iconSize} style={{ color: meta.color }} />;
      case 'cpu':
        return <Cpu size={iconSize} style={{ color: meta.color }} />;
      case 'landmark':
        return <Landmark size={iconSize} style={{ color: meta.color }} />;
      default:
        return <Shield size={iconSize} style={{ color: meta.color }} />;
    }
  };

  return (
    <div
      className={`flex ${sizeClasses} shrink-0 items-center justify-center rounded-full border-2 shadow-md transition`}
      style={{
        borderColor: meta.color,
        backgroundColor: 'rgba(24, 24, 27, 0.94)',
        boxShadow: `0 0 10px ${meta.glowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.35)`,
      }}
    >
      {renderIcon()}
    </div>
  );
};
