/**
 * The containers line of a project (`project.signal`): its address and whether
 * it runs on one row, then start, restart, stop and open. Nothing for a project
 * without a stack.
 */
import { createElement, Fragment, useEffect, useState, type ReactElement } from 'react';
import { ExternalLink, Play, RotateCw, Square } from 'lucide-react';
import { ProjectSignalAction, ProjectSignalLine, useProjectSignal } from '@timon/ui';
import { toast } from '@timon/system';
import { DockerIcon } from './docker-icon.js';
import { containersDown, dockerDetail, dockerProblems, dockerSignal, dockerTone, hasStack } from './readings.js';
import { dockerStatus, runDockerAction } from './status.js';
import { t } from './strings.js';

type DockerAction = 'start' | 'stop' | 'restart';

export function DockerSignalLine(): ReactElement | null {
  const signal = useProjectSignal();
  const slug = signal?.project ?? null;
  const docker = dockerStatus.use(slug);
  const [busy, setBusy] = useState<DockerAction | null>(null);

  async function act(action: DockerAction): Promise<void> {
    if (!slug) return;
    setBusy(action);
    try {
      await runDockerAction(slug, action);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  // The band runs it project after project and lists a failure: it must reject, not toast.
  const start = () => (slug ? runDockerAction(slug, 'start') : Promise.resolve());
  const problems = dockerProblems(docker, start, <DockerIcon />);
  const report = signal?.report;
  useEffect(() => { report?.(problems); });

  if (!signal || !hasStack(docker)) return null;
  const sentence = dockerSignal(docker);
  const tone = dockerTone(docker);
  const reachable = docker.state !== 'no-docker';
  const up = docker.containers.length - containersDown(docker);

  return (
    <ProjectSignalLine
      icon={<DockerIcon />}
      label={t('signal.containers')}
      text={sentence?.text ?? ''}
      detail={dockerDetail(docker)}
      tone={tone ?? 'neutral'}
    >
      {reachable && docker.state !== 'running' && (
        <ProjectSignalAction label={t('signal.startProjectContainers')} tone="attention" busy={busy === 'start'} onClick={() => void act('start')}>
          <Play aria-hidden />
        </ProjectSignalAction>
      )}
      {reachable && docker.state !== 'stopped' && (
        <ProjectSignalAction label={t('signal.restartContainers')} busy={busy === 'restart'} onClick={() => void act('restart')}>
          <RotateCw aria-hidden />
        </ProjectSignalAction>
      )}
      {reachable && up > 0 && (
        <ProjectSignalAction label={t('signal.stopContainers')} busy={busy === 'stop'} onClick={() => void act('stop')}>
          <Square aria-hidden />
        </ProjectSignalAction>
      )}
      {docker.url && (
        <ProjectSignalAction label={t('signal.openUrl', { url: docker.url.replace(/^https?:\/\//, '') })} href={docker.url}>
          <ExternalLink aria-hidden />
        </ProjectSignalAction>
      )}
    </ProjectSignalLine>
  );
}
