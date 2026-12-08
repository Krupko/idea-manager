import './Header.scss';
import { Codepen } from '@/components/ui/Icon/Codepen';
import { Github } from '@/components/ui/Icon/Github';
import { useTheme } from '@/hooks/useTheme';
import { Shape } from '@/components/ui/Icon/Shape';
import { useSearchParams } from 'react-router-dom';
import { UserMenu } from './userMenu/UserMenu';
import type { ReactNode } from 'react';
import { Sun, Moon, Menu as MenuIcon } from 'lucide-react';

interface HeaderIcon {
  id: string;
  icon?: ReactNode;
}

interface HeaderProps {
  onMenuClick: () => void;
}

const headerIcon: HeaderIcon[] = [
  { id: 'github', icon: <Github /> },
  { id: 'shape', icon: <Shape /> },
  { id: 'codepen', icon: <Codepen /> },
];

export const Header = ({ onMenuClick }: HeaderProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';
  const { theme, toggleTheme } = useTheme();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    if (value.trim()) {
      setSearchParams({ search: value });
    } else {
      setSearchParams({});
    }
  };

  return (
    <header className='header'>
      <button
        className='header__burger'
        onClick={onMenuClick}
        type='button'
      >
        <MenuIcon size={24} />
      </button>

      <div className='search'>
        <input
          type='text'
          placeholder='Search'
          value={searchQuery}
          onChange={handleSearchChange}
        />
      </div>

      <div className='header-wrap-icons'>
        <div className='header-icons'>
          <button
            onClick={toggleTheme}
            type='button'
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить темную тему'}
            title={theme === 'dark' ? 'Светлая тема' : 'Темная тема'}
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          {headerIcon.map((item) => (
            <button
              key={item.id}
              type='button'
              aria-label={item.id}
            >
              {item.icon}
            </button>
          ))}
        </div>

        <UserMenu />
      </div>
    </header>
  );
};
