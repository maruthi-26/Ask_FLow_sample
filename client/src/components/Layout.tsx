import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

export const Layout: React.FC = () => {
  return (
    <div className="flex h-screen w-full bg-slate-950 overflow-hidden text-slate-100">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-slate-950">
        <Outlet />
      </main>
    </div>
  );
};
