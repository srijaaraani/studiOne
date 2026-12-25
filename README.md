# studiOne
A personal creative space for collecting things worth revisiting, organizing projects and tracking goals. It's an Android app, built with web code.

## What works so far
**Stash:** share a link from any app (browser, Instagram, YouTube…) and pick **studiOne** in the share menu. Choose a group, tap Save, and you're sent back to where you were. Links show a thumbnail when the site gives one. You can also tap **+** to paste a link.

Groups can be created, renamed and deleted. Links can be opened, moved, copied or deleted. Everything is stored on the phone; there are no accounts yet.

## Getting the app
Every push to `main` or a `feature/` branch builds the app on GitHub (see the Actions tab). The install file is attached to each run as **studione-apk**.

## Working on it
```
npm install
npm run dev        # the app in a normal browser (sharing only works on the phone)
npm run build      # build the web part
npx cap sync android   # copy it into the Android project
```

## What each part does
- `src/App.tsx`: the app's frame. Switches screens, shows the save sheet, listens for shared links.
- `src/screens/Home.tsx`: the home screen with all your Stash groups.
- `src/screens/GroupScreen.tsx`: one group and its links.
- `src/components/SaveSheet.tsx`: the sheet for saving a link into a group.
- `src/lib/store.tsx`: all Stash data and how it's saved on the phone.
- `src/lib/links.ts`: finds the link in shared text and fetches its title and thumbnail.
- `src/lib/shareIn.ts` + `android/app/src/main/java/app/studione/ShareInPlugin.java`: the bridge that receives links from Android's share menu.
- `src/index.css`: the look. The four colors are at the top.
- `android/`: the Android project. `capacitor.config.ts` holds the app's name and id.
- `.github/workflows/android.yml`: the GitHub build that makes the install file.
