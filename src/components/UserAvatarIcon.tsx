import React from 'react';
import { getAvatarForUser } from '../data/avatars';
import {
  HardHat,
  Compass,
  Building2,
  Navigation,
  Calculator,
  Droplets,
  Layers,
  Trophy,
  Box,
  Cog,
  Zap,
  Ruler,
} from 'lucide-react';

interface UserAvatarIconProps {
  avatarId?: string | null;
  seed?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showOnlineDot?: boolean;
  isOnline?: boolean;
  className?: string;
}

export const UserAvatarIcon: React.FC<UserAvatarIconProps> = ({
  avatarId,
  seed,
  size = 'md',
  showOnlineDot = false,
  isOnline = false,
  className = '',
}) => {
  const avatar = getAvatarForUser(avatarId, seed);

  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
  };

  const iconSizes = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-8 h-8',
  };

  const dotSizes = {
    xs: 'w-2 h-2',
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
    xl: 'w-4 h-4',
  };

  const renderIcon = () => {
    const iconClass = `${iconSizes[size]} ${avatar.textColor}`;
    switch (avatar.iconName) {
      case 'hardhat':
        return <HardHat className={iconClass} />;
      case 'compass':
        return <Compass className={iconClass} />;
      case 'crane':
        return <Building2 className={iconClass} />;
      case 'theodolite':
        return <Navigation className={iconClass} />;
      case 'calculator':
        return <Calculator className={iconClass} />;
      case 'hydraulics':
        return <Droplets className={iconClass} />;
      case 'structure':
        return <Layers className={iconClass} />;
      case 'trophy':
        return <Trophy className={iconClass} />;
      case 'cube':
        return <Box className={iconClass} />;
      case 'gear':
        return <Cog className={iconClass} />;
      case 'spark':
        return <Zap className={iconClass} />;
      case 'ruler':
        return <Ruler className={iconClass} />;
      default:
        return <HardHat className={iconClass} />;
    }
  };

  return (
    <div className={`relative shrink-0 inline-block ${className}`}>
      <div
        className={`${sizeClasses[size]} rounded-2xl bg-gradient-to-br ${avatar.bgGradient} border ${avatar.borderColor} flex items-center justify-center shadow-md select-none transition-transform hover:scale-105`}
        title={avatar.name}
      >
        {renderIcon()}
      </div>

      {showOnlineDot && (
        <span
          title={isOnline ? 'Online in realtime' : 'Offline'}
          className={`absolute -bottom-0.5 -right-0.5 ${dotSizes[size]} rounded-full border-2 border-zinc-950 transition-colors ${
            isOnline
              ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
              : 'bg-zinc-500'
          }`}
        />
      )}
    </div>
  );
};
