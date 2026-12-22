import type { CSSProperties } from 'react';

export interface AccordionGalleryItem {
  id?: string | number;
  title: string;
  shortTitle?: string;
  eyebrow?: string;
  subtitle?: string;
  image?: string;
  fit?: 'cover' | 'contain';
  background?: string;
  href?: string;
  ctaLabel?: string;
}

export interface AccordionGalleryProps {
  items: AccordionGalleryItem[];
  orientation?: 'horizontal' | 'vertical';
  defaultIndex?: number;
  height?: number;
  gap?: number;
  radius?: number;
  showIndex?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function AccordionGallery(props: AccordionGalleryProps): JSX.Element;
export default AccordionGallery;
