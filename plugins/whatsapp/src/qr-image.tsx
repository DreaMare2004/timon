import { createElement, useMemo, type ReactElement } from 'react';
import { qrCode } from './qr.js';
import { t } from './strings.js';

/** Light modules a reader needs around the code. */
const QUIET = 4;

/** The link, for the camera of a phone. Black on white in both themes: not every camera reads the reverse. */
export function QrImage({ url }: { url: string }): ReactElement {
  const { side, path } = useMemo(() => {
    const rows = qrCode(url);
    return {
      side: rows.length + 2 * QUIET,
      path: rows.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x + QUIET} ${y + QUIET}h1v1h-1z`] : []))).join(''),
    };
  }, [url]);
  return (
    <figure className="m-0 flex flex-col items-center gap-2">
      <svg role="img" aria-label={t('scan')} viewBox={`0 0 ${side} ${side}`} shapeRendering="crispEdges" className="size-44 rounded-xl" data-qr="">
        <rect width={side} height={side} fill="#fff" />
        <path d={path} fill="#000" />
      </svg>
      <figcaption aria-hidden className="text-[13px]">{t('scan')}</figcaption>
    </figure>
  );
}
