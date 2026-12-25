import { execFileSync } from 'node:child_process';

/**
 * The time (ISO) that marks which app a bundle is: the time of the commit it is
 * built from. Members read it in Settings, so a phone's app can be matched to a
 * commit.
 *
 * It is the commit's time, not the build's, so building the same commit twice
 * gives the same bundle and re-running a deploy does not make every installed
 * app fetch and reload again. Without git (an exported source tree), the build
 * time stands in.
 */
export function appVersionTime(root: string): string {
  try {
    const stamp = execFileSync('git', ['log', '-1', '--format=%cI'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const time = new Date(stamp);
    if (stamp && !Number.isNaN(time.getTime())) return time.toISOString();
  } catch {
    // No git here: fall through to the build time.
  }
  return new Date().toISOString();
}
