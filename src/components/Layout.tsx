import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

export const Layout: React.FC = () => {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 h-full overflow-hidden relative">
        <div className="h-8 w-full drag-region fixed top-0 left-0 right-0 z-50 bg-black/10 backdrop-blur pointer-events-auto" />
        <main className="flex-1 h-full overflow-auto relative p-8 pt-12">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
