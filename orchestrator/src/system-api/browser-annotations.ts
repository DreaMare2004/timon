/**
 * System area `browser-annotations`: the sealed store of what a person pointed at
 * in the built-in browser. It stays with the browser, which also writes to it, so
 * the annotations outlive the package that shows them.
 */
import { formatBrowserAnnotations } from '../browser-annotation-format.js';
import { ANNOTATION_COMMENT_MAX } from '../browser-annotation-rules.js';
import {
  annotationStateOf, deleteBrowserAnnotation, getBrowserAnnotation, listBrowserAnnotations, listMissionAnnotations,
  MAX_ANNOTATIONS_PER_BATCH, missionAnnotationProfile, missionAnnotationView, missionMayReachAnnotation, ownerAnnotationView,
  picksOf, purgeBrowserAnnotations, readBrowserAnnotation, readBrowserAnnotationThumbnail, RESOLUTION_NOTE_MAX, resolveBrowserAnnotation,
  saveBrowserAnnotations, sendBrowserAnnotations, setBrowserAnnotationComment, withdrawBrowserAnnotations,
} from '../browser-annotations.js';

export function open() {
  return {
    ANNOTATION_COMMENT_MAX, annotationStateOf, deleteBrowserAnnotation, formatBrowserAnnotations, getBrowserAnnotation,
    listBrowserAnnotations, listMissionAnnotations, MAX_ANNOTATIONS_PER_BATCH, missionAnnotationProfile, missionAnnotationView,
    missionMayReachAnnotation, ownerAnnotationView, picksOf, purgeBrowserAnnotations, readBrowserAnnotation,
    readBrowserAnnotationThumbnail, RESOLUTION_NOTE_MAX, resolveBrowserAnnotation, saveBrowserAnnotations, sendBrowserAnnotations,
    setBrowserAnnotationComment, withdrawBrowserAnnotations,
  };
}
