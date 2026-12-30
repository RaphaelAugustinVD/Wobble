# Music Blob

A floating desktop blob that reacts to your computer's sound and takes its colors from the current cover.
Needs Windows 10 (version 1809 or later) or Windows 11, and Node.js 22.12 or later.

## Run it

1. Install the LTS version of Node.js from https://nodejs.org
2. Double-click `Start Music Blob.bat`. The first run downloads about 150 MB or more, so give it a few minutes.
3. Play something in Spotify on the same computer.

## Use it

- Drag the blob to move it. Clicks around it pass through to your desktop.
- Hover to see the song.
- Right-click for style, size, sensitivity, always on top and Quit.

## If something is off

- No reaction to music: right-click, then Restart listening.
- To check the blob without music, open a terminal in this folder and run `npm run demo`.
  If the demo moves but Spotify doesn't move it, the problem is in listening to the sound.

Sound is only measured live. Nothing is recorded, saved or sent anywhere.

## Files

- `src/main.js`: window, menu, sound access
- `src/media.js`: reads the current song and cover from Windows
- `src/beat.js`: finds bass and treble hits
- `src/palette.js`: picks colors from the cover
- `src/blob.js`: draws the blob
- `src/app.js`: connects all of it
