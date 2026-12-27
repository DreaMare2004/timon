import { useLayoutEffect } from 'react';
import { installPackageStyles } from '@timon/system';
import libraryCss from '@xyflow/react/dist/style.css';
import canvasCss from './canvas.css';

/** The styles of the canvas library and Timon's over them, there while a canvas is: it measures its nodes in the page. */
export function useCanvasStyles(): void {
  useLayoutEffect(() => installPackageStyles('workflows/canvas', `${libraryCss}\n${canvasCss}`), []);
}
