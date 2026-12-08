import './Layout.scss';
import { Sidebar } from './Sidebar/Sidebar.tsx';
import { Header } from './Header/Header';
import { type ReactNode, useState } from 'react';

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <div className='frame'>
      <Sidebar
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      {isMobileSidebarOpen && (
        <div
          className='mobile-overlay'
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <div className='content'>
        <Header onMenuClick={() => setIsMobileSidebarOpen(true)} />
        <main className='main'>{children}</main>
      </div>
    </div>
  );
};
