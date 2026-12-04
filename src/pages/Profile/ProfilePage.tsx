import { useAuth } from '@/hooks/useAuth';
import { useState, useEffect, type SyntheticEvent } from 'react';
import { supabase } from '@/lib/supabase';
import './ProfilePage.scss';
import { useNavigate } from 'react-router-dom';

export const ProfilePage = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const navigate = useNavigate();

  // Синхронизация с profile при загрузке
  useEffect(() => {
    if (profile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(profile.name || '');
      setAvatarUrl(profile.avatar_url || '');
    }
  }, [profile]);

  const handleSave = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    setMessage(null);

    const { error } = await supabase
      .from('profiles')
      .update({ name: name.trim() || null, avatar_url: avatarUrl.trim() || null })
      .eq('id', user.id);
    if (error) {
      setMessage({ type: 'error', text: 'Ошибка сохранения:' + error.message });
      setLoading(false);
      return;
    }

    await refreshProfile();

    setMessage({ type: 'success', text: 'Профиль обновлен!' });
    setLoading(false);
  };

  if (!user) {
    return <div style={{ padding: '20px', color: '#fff' }}>Пожалуйста авторизуйтесь</div>;
  }

  return (
    <div className='profile-page'>
      <div className='profile-card'>
        <h1 className='profile-card__title'>Мой Профиль</h1>

        <form className='profile-form' onSubmit={handleSave}>
          <div className='profile-form__avatar-preview'>
            <img
              src={avatarUrl || '/avatar.png'}
              alt='avatar'
              onError={(e) => {
                e.currentTarget.src = '/avatar.png';
              }}
            />
          </div>

          <div className='profile-form__field'>
            <label htmlFor='name'>Имя</label>
            <input
              id='name'
              type='text'
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='Ваше имя'
            />
          </div>

          <div className='profile-form__field'>
            <label htmlFor='avatarUrl'>Ссылка на аватар</label>
            <input
              id='avatar'
              type='text'
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder='https://example.com/avatar.jpg'
            />
          </div>

          <button className='profile-form__submit' type='submit' disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить'}
          </button>

          <button className='profile-form__close' type='button' onClick={() => navigate(-1)}>
            {message && (
              <div className={`profile-form__message profile-form__message--${message.type}`}>
                {message.text}
              </div>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
