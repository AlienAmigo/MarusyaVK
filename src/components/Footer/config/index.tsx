import React from 'react';

import vkImg from '../assets/vk.svg?react';
import ytImg from '../assets/yt.svg?react';
import okImg from '../assets/ok.svg?react';
import tgImg from '../assets/tg.svg?react';

import { socialLinks } from '@config';

export const footerConfig: {
  href: string;
  label: string;
  icon: React.FunctionComponent<React.SVGProps<SVGSVGElement>>;
}[] = [
  {
    href: socialLinks.vk,
    label: 'MarusyaVK во ВКонтакте',
    icon: vkImg,
  },
  {
    href: socialLinks.yt,
    label: 'MarusyaVK на YouTube',
    icon: ytImg,
  },
  {
    href: socialLinks.ok,
    label: 'MarusyaVK в Одноклассниках',
    icon: okImg,
  },
  {
    href: socialLinks.tg,
    label: 'MarusyaVK в Telegram',
    icon: tgImg,
  },
];
