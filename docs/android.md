# Android and updates

The [README](../README.md#android) has the commands for building, signing and
releasing. This page explains the project behind them.

## The native project

`android/` is Capacitor's project and is kept in git. The web build is copied into
it by `cap sync` (part of `pnpm android:sync`), and the copy is ignored by git.

Two Java files are Latvio's own:

- `MainActivity.java` registers the updater and draws edge to edge.
- `AppUpdaterPlugin.java` downloads an APK and opens the installer.

`android/app/capacitor.build.gradle` and `android/capacitor.settings.gradle` are
generated. They change when a plugin is added; commit them, don't edit them.

| Plugin | For |
| --- | --- |
| `@capacitor/app` | the back button, and leaving the app from Home |
| `@capacitor/keyboard` | used by Ionic, which hides the tabs while the keyboard is open |
| `@capacitor-community/text-to-speech` | reading aloud |
| `CapacitorHttp` (part of the core) | Tēzaurs, without CORS |

Android 8 (API 26) is the oldest version supported. Building needs JDK 21 and
Android SDK 37, and the Capacitor CLI needs Node 24 or newer. `pnpm dev` and the
tests also run on Node 22.

## Version

`package.json` has the only version number. Gradle makes the version name and code
from it (`1.2.3` becomes `10203`), and the web code compares it with the latest
release. Minor and patch must stay below 100. Raise it for a release and not
before.

## How the app updates itself

Code: `src/update`, `UpdateCard.tsx`, `AppUpdaterPlugin.java`.

1. `useAppUpdate` asks GitHub for the latest release at the start, and again when
   the app comes to the front after six hours. Only on a device.
2. `pickUpdate` accepts it if its tag is a higher version and an `.apk` is attached.
3. The user taps Update. The plugin downloads to the cache as `update.apk` and
   reports the progress.
4. Android's installer opens and asks for confirmation.

A failed check stays silent and is repeated the next time. "Later" hides that
version until the app is started again.

Things that are easy to break:

- Android refuses an update that is signed with another key. Losing the key means
  every user has to uninstall the app, **and that deletes their words**.
- A debug build has another key than a release, so neither installs over the other.
- The download has a thread of its own, because Capacitor runs all plugin calls on
  one that they share.
- `REQUEST_INSTALL_PACKAGES` and the `FileProvider` in the manifest are what allows
  the installer to open the file.
