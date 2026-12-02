import './Header.scss';
import { Codepen } from '@/components/ui/Icon/Codepen';
import { Github } from '@/components/ui/Icon/Github';
import { Shape } from '@/components/ui/Icon/Shape';
import { useSearchParams } from 'react-router-dom';
import { UserMenu } from './userMenu/UserMenu';
import type { ReactNode } from 'react';

interface HeaderIcon {
  id: string;
  icon?: ReactNode;
}

const headerIcon: HeaderIcon[] = [
  { id: 'github', icon: <Github /> },
  { id: 'shape', icon: <Shape /> },
  { id: 'codepen', icon: <Codepen /> },
];

export const Header = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';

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
      <div className='search'>
        <input type='text' placeholder='Search' value={searchQuery} onChange={handleSearchChange} />
      </div>

      <div className='header-wrap-icons'>
        <div className='header-icons'>
          {headerIcon.map((item) => (
            <button key={item.id} type='button' aria-label={item.id}>
              {item.icon}
            </button>
          ))}
        </div>

        <UserMenu />
      </div>
    </header>
  );
};
