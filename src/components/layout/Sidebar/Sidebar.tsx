import './Sidebar.scss';
import { IconBar } from './IconBar';
import { NavPanel } from './NavPanel/NavPanel.tsx';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  return (
    <>
      <div className={`aside ${isOpen ? 'aside--open' : ''}`}>
        <IconBar />
        <NavPanel onClose={onClose} />
      </div>
    </>
  );
};
