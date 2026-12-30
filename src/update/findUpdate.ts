import { version as INSTALLED_VERSION } from '../../package.json'
import { getJson } from '../lookup/http.ts'

/** Newest published release; GitHub leaves drafts and pre-releases out of it. */
const LATEST_RELEASE = 'https://api.github.com/repos/dmytropolizhai/latvio/releases/latest'

export type GitHubRelease = {
  tag_name: string
  assets: { name: string; browser_download_url: string }[]
}

export type AppUpdate = { version: string; apkUrl: string }

type Version = [major: number, minor: number, patch: number]

/** Reads `v1.2.3` or `1.2.3`; anything else isn't a version we release. */
function parseVersion(text: string): Version | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(text)
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null
}

export function isNewer(candidate: string, installed: string): boolean {
  const next = parseVersion(candidate)
  const current = parseVersion(installed)
  if (!next || !current) return false

  const changed = next.findIndex((part, index) => part !== current[index])
  return changed !== -1 && next[changed] > current[changed]
}

/** The release as an update, unless it is not newer or has no APK attached. */
export function pickUpdate(release: GitHubRelease, installed: string): AppUpdate | null {
  if (!isNewer(release.tag_name, installed)) return null
  const apk = release.assets.find((asset) => asset.name.endsWith('.apk'))
  if (!apk) return null
  return { version: release.tag_name.replace(/^v/, ''), apkUrl: apk.browser_download_url }
}

export async function findUpdate(signal: AbortSignal): Promise<AppUpdate | null> {
  const release = await getJson<GitHubRelease>(new URL(LATEST_RELEASE), signal)
  return release ? pickUpdate(release, INSTALLED_VERSION) : null
}
