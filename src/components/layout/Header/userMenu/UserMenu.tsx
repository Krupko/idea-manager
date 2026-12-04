import './UserMenu.scss';
import { useAuth } from '@/hooks/useAuth';
import { LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export const UserMenu = () => {
  const { user, profile, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false); // Состояние меню, открыто ли...
  const menuRef = useRef<HTMLDivElement>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [prevAvatarUrl, setPrevAvatar] = useState(profile?.avatar_url);
  const [avatarTimestamp, setAvatarTimestamp] = useState(() => Date.now());

  useEffect(() => {
    if (profile?.avatar_url !== prevAvatarUrl) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPrevAvatar(profile?.avatar_url);
      setAvatarError(false);
      setAvatarTimestamp(Date.now());
    }
  }, [profile?.avatar_url, prevAvatarUrl]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (e.target && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const navigate = useNavigate();

  const handleLogout = async () => {
    setIsOpen(false);
    await signOut();
  };

  if (!user) return null;

  const avatarSrc =
    avatarError || !profile?.avatar_url
      ? '/avatar.png'
      : `${profile.avatar_url}${profile.avatar_url.includes('?') ? '&' : '?'}t=${avatarTimestamp}`;

  return (
    <div className='user-menu' ref={menuRef}>
      <button
        className='user-menu__trigger'
        type='button'
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup='menu'
      >
        <span className='user-menu__email'>{profile?.name || user.email}</span>
        <div className='user-menu__avatar'>
          <img
            src={avatarSrc}
            key={profile?.avatar_url}
            alt='Аватар'
            width={35}
            height={35}
            onError={() => setAvatarError(true)}
          />
        </div>
      </button>

      {isOpen && (
        <div className='user-menu__dropdown' role='menu'>
          <button
            className='user-menu__item'
            type='button'
            role='menuitem'
            onClick={() => {
              navigate('/profile');
              setIsOpen(false);
            }}
          >
            <User size={16} />
            <span>Профиль</span>
          </button>

          <div className='user-menu__divider' />

          <button
            className='user-menu__item user-menu__item--danger'
            type='button'
            role='menuitem'
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Выйти</span>
          </button>
        </div>
      )}
    </div>
  );
};
