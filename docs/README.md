# Latvio's code, explained

How the code works and why it is built this way. What the app is for is in
[PRODUCT.md](../PRODUCT.md); how to run, build and release it is in the
[README](../README.md).

| Read this | Before you work on |
| --- | --- |
| [architecture.md](architecture.md) | anything, if you are new here: the parts, and what happens when a word is looked up |
| [lookup.md](lookup.md) | `src/lookup`: the word services, parsing Tēzaurs, saved and partial answers |
| [storage.md](storage.md) | `src/store`: what is kept on the device, and how to change its shape without losing words |
| [lessons.md](lessons.md) | `src/lessons`: the course, a lesson under way, the path on Home |
| [practice.md](practice.md) | `src/practice`: when a word is due, sessions, days and streaks |
| [interface.md](interface.md) | `src/pages`, `src/components`, `src/navigation`, `src/theme`, `src/cloth`, `src/speech` |
| [android.md](android.md) | `android/` and `src/update`: the native project and the updates the app installs itself |
| [development.md](development.md) | tests, code conventions, and steps for common changes |

The comments in the code explain single decisions. These pages explain what
takes more than one file to see. When a change makes a page wrong, fix the page
in the same commit.
