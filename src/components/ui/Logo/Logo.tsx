import React from 'react';

import LogoImg from './assets/logo.svg?react';

import { LogoThemeEnum } from '@components/ui/Logo/config';

export interface ILogoProps extends React.SVGProps<SVGSVGElement> {
  theme?: LogoThemeEnum;
  alt?: string;
}

export const Logo: React.FC<ILogoProps> = props => {
  const { theme = LogoThemeEnum.DARK, alt = 'Маруся ВК. Логотип', ...svgProps } = props;

  return (
    <LogoImg
      {...svgProps}
      color={theme === LogoThemeEnum.DARK ? '#ffffff' : '#000000'}
      role="img"
      aria-label={alt}
    />
  );
};
