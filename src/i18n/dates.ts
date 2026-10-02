import { es } from 'date-fns/locale';
import type { Locale as DateLocale } from 'date-fns';

/** date-fns locale for the app language ("hace 3 horas" in Spanish). */
export function dateLocale(locale: string): DateLocale | undefined {
    return locale === 'es' ? es : undefined;
}
