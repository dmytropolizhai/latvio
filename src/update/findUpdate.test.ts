import { describe, expect, it } from 'vitest'
import { isNewer, pickUpdate, type GitHubRelease } from './findUpdate.ts'

describe('isNewer', () => {
  it('compares numerically, most significant part first', () => {
    expect(isNewer('v0.1.1', '0.1.0')).toBe(true)
    expect(isNewer('0.10.0', '0.9.9')).toBe(true)
    expect(isNewer('1.0.0', '0.9.9')).toBe(true)
  })

  it('rejects the same and older versions', () => {
    expect(isNewer('v0.1.0', '0.1.0')).toBe(false)
    expect(isNewer('0.9.9', '1.0.0')).toBe(false)
  })

  it('ignores tags that are not plain versions', () => {
    expect(isNewer('nightly', '0.1.0')).toBe(false)
    expect(isNewer('v2.0.0-beta.1', '0.1.0')).toBe(false)
  })
})

describe('pickUpdate', () => {
  const release = {
    tag_name: 'v0.2.0',
    assets: [
      { name: 'checksums.txt', browser_download_url: 'https://example.com/checksums.txt' },
      { name: 'app-release.apk', browser_download_url: 'https://example.com/app-release.apk' },
    ],
  } satisfies GitHubRelease

  it('points at the attached APK', () => {
    expect(pickUpdate(release, '0.1.0')).toEqual({
      version: '0.2.0',
      apkUrl: 'https://example.com/app-release.apk',
    })
  })

  it('finds nothing when up to date or when no APK is attached', () => {
    expect(pickUpdate(release, '0.2.0')).toBeNull()
    expect(pickUpdate({ ...release, assets: [] }, '0.1.0')).toBeNull()
  })
})
