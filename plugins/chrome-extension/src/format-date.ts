import { dateTimeFormat } from '@timon/system';

export const formatDate = (ms: number): string => dateTimeFormat({ dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms));
