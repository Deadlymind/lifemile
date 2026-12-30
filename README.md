# LifeMile

[Open LifeMile](https://lifemile.deadlymind.com/)

Walk from a first year to the present. At 40 years on 2 km, each year covers 50 metres. Write a memory, add a photo and draw a path on the map or record it by walking once. During the walk each memory appears with a chime. At home you can move the slider, select a year or step through memories. Print makes an A5 booklet with a north-up outline of the route and a row for each year. On a shared year, each memory gets its own line.

## Run locally

Use Node.js 22 or newer from this folder.

```sh
node tools/serve.mjs
```

Open [LifeMile on this computer](http://127.0.0.1:4405/). The app uses plain browser modules. It needs no build or installation. A phone needs HTTPS for location and screen wake access. After a first visit the app shell works offline. The street map needs a connection.

## Two designs

The sunset is the default. **New design** opens an illustrated contour map with a memory panel and a light or dark choice. The valley is fictional. The path preview and printed outline show your chosen route. Both designs share the same saved work. Active GPS sessions and unsaved changes stay open in their original tab when you switch. The globe changes language in place, including inside the memory, path and gift dialogs. Your own captions and greetings stay as you wrote them. Narration uses the selected language when the device has a matching local voice.

Set a language with the globe or open a link like `?lang=ja`. An explicit address takes priority over the last globe choice, then browser languages and finally English. The app loads the chosen translation from this site. English and languages you’ve opened are available offline once cached.

A Loadout cookie remembers an explicit design choice across apps for a year. Returning to classic removes it. A link with `?look=new` opens the second design for a visit. After the worker has cached both pages you can switch offline. CI runs the changes through a local Caddy container on Chromium, Firefox and WebKit.

## Your own walk

1. **New walk** clears the program-made example after confirmation. Set your first year. Add your memories or edit the beginning and today with the pencil buttons. Adding an earlier year moves the beginning back. The finish uses the current calendar year.
2. **Change path** opens the map. Use your location or enter coordinates. Tap each bend and use Undo for corrections. With the map focused, use the arrows to pan, Shift for bigger steps, + and − to zoom, and Enter to place a point. Or start with an empty path and choose **Record my walk**, walk once and pause recording. **Open GPX** imports a single route or continuous track segment up to 4 MB. Split disconnected tracks first to avoid invented distances. **Use path** keeps the result. The example rectangle is invented. The sunset illustration represents time and the path outline shows your route. Neither is turn-by-turn guidance.
3. Choose **Read memories aloud** for narration in the page language and **Vibrate on arrival** for a short pulse if supported. Narration needs an on-device voice. Long spoken memories may lag behind the screen. **Start walk** near the first point. Leave the page visible and keep the screen on. The app asks for a screen wake lock where available. A locked screen can stop position reports. To resume after a reload, stand near your last position and press **Resume walk**. If several memories arrive together after a gap, they open in order about two thirds of a second apart. The earlier photos and captions stay below the controls for review. Less than 20 m between memories can make them hard to separate. A longer path helps.
4. **Save file** downloads your years, captions, resized photos and chosen path as a LifeMile JSON file. Use **Open** to take it to another phone. This file includes exact route coordinates. Share it only with trusted people. Walking progress and unfinished edits stay on the current device. Back up before leaving because a browser can clear local data.
5. **Give this walk as a gift** adds a greeting of up to 600 characters. Save the gift file and give it to the recipient. **Open** shows the greeting before asking whether to replace their walk.

**Undo last change** restores the previous walk, including its walking position and path draft, after a reload too. Removing a photo or clearing points has a separate undo inside its editor. A second tab cannot overwrite newer saves. If it gets a warning, finish any edits in that tab and export a file before reloading.

New walks can start up to 200 years ago. A saved walk keeps its original start year as the calendar advances, and you can still edit its earliest memories. When you reopen the walk, the finish moves to the current year and the distance per year adjusts.

One walk can hold 200 memories, each with up to 160 characters and an optional JPG, PNG or WebP photo up to 20 MB and 64 megapixels. The browser scales photos to a maximum of 1,200 pixels along the longest edge and saves them as JPEG. The file limit is 32 MB. Routes can be 1 m to 80 km with up to 10,000 points, within 85 degrees north and south. The map editor is designed for local walks away from the date line.

## Privacy and credits

Memories, images, GPS fixes and route calculations stay on the device. Edits, drafts, the previous walk and walking progress use IndexedDB. Older local-storage bookmarks still open. Local storage remembers your narration, vibration, language and theme preferences. Speech only uses a device voice marked local by your browser. Opening the editor requests visible map tiles from [OpenFreeMap](https://openfreemap.org/), which receives the IP address and map area. Centring the map on a GPS recording can reveal its vicinity. There is no tracking, key, account or application server.

Map data from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), via [OpenMapTiles](https://openmaptiles.org/) and OpenFreeMap. The tile decoder is adapted from Down My Street. The illustrations and example are drawn in code. [Atkinson Hyperlegible Next](fonts/LICENSE.txt) and [Outfit](fonts/outfit.OFL.txt) are bundled under the SIL Open Font License. All interface, speech, print, preview and 404 words come from `src/en.js` or the matching file in `locales/`. Use `?pseudo=1` to mark them. `src/words.js` handles variables and number, list and plural formatting. The release runner uses `tools/pages.mjs` to prepare translated previews, search metadata and 404 pages. `test/locales.mjs` checks the tables. `test/languages.mjs` exercises the packed pages at 320, 390 and 1440 px, including file round trips, simulated narration, print and offline changes in Arabic, Japanese, Russian, German and Hindi.

## Evidence and limits

Run `node test/proof.mjs` to reproduce the deterministic simulation. The test independently builds positions on 300 two-kilometre paths, including loops, curves and sharp bends. Walkers change pace, turn back for 50–200 m and return to finish. It samples every second with independent Gaussian errors of 5 m per axis, a random extra 20–30 m jump once per 100 readings, and three gaps of 30 seconds per walk. Each route has 81 memories at 25 m intervals.

The app and proof share the starting distance check, route tracker and display queue in `LiveWalk`. A virtual clock runs the same callbacks as the browser, including the 650 ms delay between cards and a full 30 Hz frame for each opening. The test interpolates the actual walker position between one-second samples when the display callback runs. It checks every displayed index in order on each walk and requires at least 95% of all openings within 15 m.

| Local proof measurement | Result |
| --- | ---: |
| GPS readings | 429,824 |
| Extra jumps | 4,299 |
| 30-second gaps | 900 |
| Memories opened once in order | 24,300 / 24,300 |
| Openings delayed by the queue | 845 |
| Within 15 metres at display time | 23,180 / 24,300 (95.39%) |
| 95th percentile absolute error | 12.53 m |
| Largest absolute error | 62.47 m |

The tracker projects onto nearby route segments and filters recent distances with a rolling median. It can follow a walker backwards while the index of opened memories only advances. No missing position is invented. Gaps can delay arrivals and overlapping paths can mislead the matcher. The proof includes the queue's delay. A slow device, hidden page or late GPS report can cause further delays.

On pushes to next and main, GitHub Actions runs the proof and `test/browser.mjs` in Chromium, Firefox and WebKit and only main packs the **live** release. Browser checks use a saved synthetic vector tile and mocked GPS. The release archive does not deploy the app anywhere.

Local headless Chrome checks covered layouts at 360, 390 and 1440 px, adding a memory, denied location, keyboard drawing, a simulated GPS fix, pausing and reopening offline. A 360 px check after the timing change observed six visible postcards in order and six chime starts across a simulated GPS outage. Checks also cover malformed progress, conflicting saves, undo, hidden arrivals, large text, focus, GPX, gift files, print rows, a simulated local voice and vibration. A real outdoor walk, real phone wake lock, outdoor audibility, live map coverage and physical printing have not been tested.
