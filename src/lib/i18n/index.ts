import { en, type Dictionary } from './en';
import { hi } from './hi';

export type Locale = 'en' | 'hi';

export function getDictionary(locale: Locale = 'en'): Dictionary {
  if (locale === 'hi') {
    return {
      ...en,
      ...hi,
    } as Dictionary;
  }

  return en;
}

export const dict = en;
