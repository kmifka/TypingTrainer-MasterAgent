import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Keyboard, FileCode, Mic, Settings, Headphones } from 'lucide-react';
import clsx from 'clsx';

const navItems = [
  { path: '/', icon: Home, label: 'Dashboard' },
  { path: '/typing', icon: Keyboard, label: 'Touch Typing' },
  { path: '/dictation', icon: Headphones, label: 'Diktat' },
  { path: '/vim', icon: FileCode, label: 'Vim Motions' },
  { path: '/steno', icon: Mic, label: 'Steno' },
  { path: '/settings', icon: Settings, label: 'Settings' },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-20 h-full bg-background border-r border-white/10 flex flex-col items-center py-6 gap-6">
      <div className="font-mono font-bold text-primary text-xl mb-4">TT</div>
      <nav className="flex flex-col gap-4 w-full items-center">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              clsx(
                'p-3 rounded-xl transition-all duration-200',
                isActive
                  ? 'bg-primary text-background shadow-lg shadow-primary/20'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              )
            }
            title={item.label}
          >
            <item.icon size={24} />
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};
