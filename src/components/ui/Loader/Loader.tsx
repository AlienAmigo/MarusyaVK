import React from 'react';
import classNames from 'classnames';

import st from './Loader.module.scss';

export interface ILoaderProps {
  className?: string;
  stretch?: boolean;
  center?: boolean;
  /**
   * Доступное имя статуса загрузки: при label спиннер объявляется как role="status".
   * Без label спиннер декоративный (aria-hidden), чтобы не участвовать в именах
   * ссылок и карточек, внутри которых он отрисован.
   */
  label?: string;
}

export const Loader: React.FC<ILoaderProps> = ({ stretch, center, className, label }) => {
  const classes = classNames(
    st.Loader,
    { [st['Loader--stretch']]: stretch, [st['Loader--center']]: center },
    className
  );

  return (
    <div
      className={classes}
      role={label ? 'status' : undefined}
      aria-live={label ? 'polite' : undefined}
    >
      {label && <span className="visually-hidden">{label}</span>}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid"
        width="30"
        height="30"
        className={st.Loader__spinner}
        aria-hidden="true"
      >
        <g data-idx="1">
          <circle
            strokeDasharray="141.37166941154067 49.12388980384689"
            r="30"
            strokeWidth="10"
            stroke="#ffffff"
            fill="none"
            cy="50"
            cx="50"
            data-idx="2"
            transform="matrix(-0.8090205947034411,0.5877802968335112,-0.5877802968335112,-0.8090205947034411,119.84004457684762,61.062014893496496)"
          ></circle>
          <g data-idx="4"></g>
        </g>
      </svg>
    </div>
  );
};
