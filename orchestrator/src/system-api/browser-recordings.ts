/**
 * System area `browser-recordings`: the sealed store of the flows a person recorded in the
 * built-in browser. It stays with the browser, which also writes to it when a recording ends on
 * its own, so the recordings outlive the package that shows them. Which agent may turn one into
 * a skill stays the daemon's to say: it is checked again at every turn of that mission.
 */
import {
  BrowserRecordingPatch, deleteBrowserRecording, dropStepsOfLearnMission, forgetCollectedBrowserRecording, getBrowserRecording,
  learnRefusal, listBrowserRecordings, markBrowserRecordingLearning, noteCollectedBrowserRecording, patchBrowserRecording, publishBrowserRecordingLearned,
  publishBrowserRecordingStarted, purgeBrowserRecordings, readBrowserRecordingSteps, revertBrowserRecordingLearning, saveBrowserRecording,
  stopBrowserRecording,
} from '../browser-recordings.js';
import { conversionAgentRefusal } from '../users/conversion-mission.js';

export function open() {
  return {
    BrowserRecordingPatch, conversionAgentRefusal, deleteBrowserRecording, dropStepsOfLearnMission, forgetCollectedBrowserRecording,
    getBrowserRecording, learnRefusal, listBrowserRecordings, markBrowserRecordingLearning, noteCollectedBrowserRecording, patchBrowserRecording,
    publishBrowserRecordingLearned, publishBrowserRecordingStarted, purgeBrowserRecordings, readBrowserRecordingSteps,
    revertBrowserRecordingLearning, saveBrowserRecording, stopBrowserRecording,
  };
}
