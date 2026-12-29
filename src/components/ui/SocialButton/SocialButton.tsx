import React from 'react';
import classNames from 'classnames';

import st from './SocialButton.module.scss';

export interface ISocialButtonProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  className?: string;
}

export const SocialButton: React.FC<ISocialButtonProps> = ({ href, label, icon, className }) => {
  const classes = classNames(st.SocialButton, className);

  return (
    <a
      href={href}
      target={'_blank'}
      rel={'noopener noreferrer'}
      aria-label={label}
      className={classes}
    >
      <span className={st['SocialButton__icon-wrapper']} aria-hidden="true">
        {icon}
      </span>
    </a>
  );
};
