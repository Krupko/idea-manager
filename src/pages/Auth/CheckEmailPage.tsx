import './AuthPage.scss';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';

export const CheckEmailPage = () => {
  return (
    <div className='auth-page'>
      <div className='auth-card' style={{ textAlign: 'center' }}>
        <Mail size={48} style={{ color: '#3b82f6', margin: '0 auto 16px' }} />
        <h1 className='auth-card__title'>Проверьте почту</h1>
        <p style={{ color: '#9ca3af', marginBottom: '24px', lineHeight: '1.5' }}>
          Мы отправили ссылку для подтверждения на ваш email. Перейдите по ней и активируйте аккаунт
        </p>
        <p className='auth-card__footer'>
          Уже подтвердили? <Link to='/login'>Войти</Link>
        </p>
      </div>
    </div>
  );
};
