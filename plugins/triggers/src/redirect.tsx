import { createElement, useEffect } from 'react';
import { useRouter } from '@timon/system';
import { t } from './strings.js';
import { sourceHref } from './model.js';

/** `/routines` became the scheduled triggers of `/triggers`: old links still land. */
export function RoutinesRedirect(): React.ReactElement {
  const router = useRouter();
  useEffect(() => { router.replace(sourceHref('schedule')); }, [router]);
  return <div className="px-6 pt-5 text-[13px] text-muted-foreground">{t('triggersPage.redirecting')}</div>;
}
