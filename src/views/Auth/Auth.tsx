import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthRegModal } from '@components/AuthRegModal';
import { CustomInput, CustomInputIconEnum } from '@components/ui/CustomInput';
import { Button } from '@components/ui/Button';

import { useAuth } from '@/hooks/api/useAuth';

import { VariantEnum } from '@/types';
import { routesEnum } from '@/routes';
import { getPostAuthRedirect } from '@/routes/getPostAuthRedirect';

import st from './Auth.module.scss';

export interface IAuthProps {
  className?: string;
}

const Auth: React.FC<IAuthProps> = ({ className }) => {
  const classes = classNames(st.Auth, className);
  const navigate = useNavigate();
  const location = useLocation();
  const postAuthRedirect = getPostAuthRedirect(location.state);
  const { login, isAuthenticated, isLoading, error, clearError, invalidateRequest } = useAuth();
  const submittingRef = useRef(false);
  const requestRef = useRef<{ abort: () => void; requestId: string } | null>(null);
  const errorId = 'auth-error';

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate(postAuthRedirect, { replace: true });
    }
  }, [isAuthenticated, navigate, postAuthRedirect]);

  useEffect(() => {
    return () => {
      const request = requestRef.current;
      if (request) {
        invalidateRequest(request.requestId);
        request.abort();
      }
      clearError();
    };
  }, [clearError, invalidateRequest]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    if (error) clearError();
  };

  const handleOnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (submittingRef.current) return;
    submittingRef.current = true;
    const request = login(formData);
    requestRef.current = request;

    try {
      await request.unwrap();
      // Навигация произойдет автоматически благодаря useEffect
    } catch {
      // Ошибка обрабатывается в slice
    } finally {
      requestRef.current = null;
      submittingRef.current = false;
    }
  };

  return (
    <>
      <h1 className={'visually-hidden'} id="auth-page-title">
        Авторизация
      </h1>
      <AuthRegModal className={classes} ariaLabelledBy="auth-page-title">
        <form
          method="post"
          onSubmit={handleOnSubmit}
          className={st.Auth__form}
          aria-label={'Форма входа'}
          aria-busy={isLoading}
        >
          {error && (
            <div id={errorId} className={st.Auth__error} role="alert">
              {error}
            </div>
          )}

          <CustomInput
            required
            className={st.Auth__input}
            icon={CustomInputIconEnum.EMAIL}
            type={'email'}
            id={'email'}
            name={'email'}
            value={formData.email}
            onChange={handleInputChange}
            placeholder={'Электронная почта'}
            aria-label={'Поле ввода электронной почты'}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            disabled={isLoading}
          />
          <CustomInput
            required
            className={st.Auth__input}
            icon={CustomInputIconEnum.PASSWORD}
            type={'password'}
            id={'password'}
            name={'password'}
            value={formData.password}
            onChange={handleInputChange}
            placeholder={'Пароль'}
            aria-label={'Поле ввода пароля'}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            disabled={isLoading}
          />
          <Button
            variant={VariantEnum.SECONDARY}
            className={st.Auth__submit}
            type="submit"
            disabled={isLoading}
            aria-label={'Кнопка входа'}
          >
            {isLoading ? 'Вход...' : 'Войти'}
          </Button>
          <Link
            to={routesEnum.REGISTER}
            state={location.state}
            className={st.Auth__registration}
            aria-label={'Ссылка на страницу регистрации'}
          >
            Регистрация
          </Link>
        </form>
      </AuthRegModal>
    </>
  );
};

export default Auth;
