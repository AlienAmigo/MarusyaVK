import React from 'react';
import classNames from 'classnames';
import { Link } from 'react-router-dom';

import { routesEnum } from '@/routes';

import st from './Page404.module.scss';

export interface IPage404 {
  className?: string;
}

const Page404: React.FC<IPage404> = ({ className }) => {
  const classes = classNames(st.Page404, className);

  return (
    <section className={classes}>
      <p className={st.Page404__code} aria-hidden="true">
        404
      </p>
      <h1 className={st.Page404__title}>Страница не найдена</h1>
      <p className={st.Page404__text}>
        Похоже, страницы по этому адресу не существует или она была перемещена.
      </p>
      <Link className={st.Page404__link} to={routesEnum.HOME}>
        Перейти на главную
      </Link>
    </section>
  );
};

export default Page404;
