const number = new Intl.NumberFormat('en',{maximumFractionDigits:1})
const metres = d => number.format(Math.round(d)) + ' m'
export const t = {
  examples:['Home by the sea','My first bicycle','Camping with Dad','Our first flat','The red canoe','Today'],
  today:'Today', begins:'The beginning', home:'Find your way back to LifeMile',
  edit:'Edit memory', add:'Add memory', photo:'Memory photo',
  metres, perYear:n => number.format(n) + ' m per year',
  scale:(years,d) => years + ' years · ' + (d < 1000 ? metres(d) : number.format(d/1000) + ' km'),
  current:(year,d) => year + ', ' + metres(d),
  location:([lng,lat]) => lat.toFixed(5) + ', ' + lng.toFixed(5),
  startAt:point => 'Start at ' + point,
  goTo:d => 'Move to your starting point, ' + metres(d) + ' away.',
  arrivals:n => n + ' memories reached',
  inRange:'On the path', offPath:'Check your path. Move closer to the line to continue.',
  finish:'You’ve reached today.', next:d => metres(Math.max(0,d)) + ' to the next memory',
  examplePath:'Example path', customPath:'Your path',
  drawn:(n,d) => n + (n===1?' point':' points') + ' · ' + metres(d),
  resume:'Resume walk', walk:'Start walk', pause:'Pause walk',
  record:'Record my walk', pauseRecord:'Pause recording', moreRecord:'Resume recording',
  recording:'Recording your path. Keep the screen on.',
  finding:'Waiting for your location…', weak:'The signal is weak. Try an open space.',
  denied:'Location unavailable. Allow location on HTTPS or localhost, or draw a path by hand.',
  noFix:'No location yet. Check your signal and try again.',
  exampleWalk:'The example path is made up. Draw or record a real path before starting your walk.',
  closeStops:'Two memories are less than 20 m apart. Try a longer path or choose different years.',
  invalid:'Choose a valid LifeMile JSON file. Your walk is unchanged.',
  badPhoto:'Choose a readable JPG, PNG or WebP photo up to 64 megapixels.',
  largePhoto:'Choose a photo between 1 byte and 20 MB.',
  largeFile:'Choose a LifeMile file under 32 MB.',
  full:'This walk is over 32 MB. Remove a photo to make space.',
  tooMany:'You can keep up to 200 memories in a walk.',
  badPath:'Choose a path from 1 m to 80 km, with up to 10,000 points.',
  badYear:'Choose a start year before today and no later than your first memory.',
  required:'Enter a year and a few words for this memory.',
  gpxError:'Choose a GPX file up to 4 MB with one route or one continuous track segment.',
  noVoice:'No on-device voice for this language. The words will still appear.',
  noBuzz:'Vibration is unavailable on this device.',
  narration:(year,text)=>year+'. '+text,
  missingGreeting:'Write a greeting first.',
  badProgress:'Your walking progress could not be read. Start again from the first point.',
  back:'Location may have paused while the screen was off. Check your place.',
  conflict:'Another tab saved changes. This tab is no longer saving. Save a file before reloading.',
  noStorage:'Browser storage unavailable. Save your file before leaving.',
  replace:'Replace this walk? Save a file first if you want to keep it.',
  remove:'Delete this memory and its photo?',
  reading:'Reading file…', saved:'File ready. Open it in LifeMile on your other phone.',
  loaded:'Your walk is open.',
  noMap:'Map unavailable. Retry online or record with GPS.',
  loading:'Loading map…', duplicate:'Choose a point at least a metre away.',
  hint:'Tap once for each bend. Drag to pan. Use the arrow keys and Enter to add the centre point.',
  endRecord:'Recording paused. Check the path, then use it or resume recording.',
  clearPath:'Clear these points from the draft?',
  resetWalk:'Return to the beginning? This resets your walking progress.',
  draft:'Your unfinished path is here. Keep drawing or clear it to start again.',
  newWalk:'Start a new walk with no memories? This replaces your current walk.',
  noOffline:'Offline access unavailable. Keep this page open.',
  choice:'Select memory for ', heading:'LifeMile — Walk through your years'
}

export const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-'+name+'"/></svg>'
const closeButton = '<button type="button" class="close" aria-label="Close">'+icon('close')+'</button>'

export const page = `
<header>
  <div class="brand"><img src="./icon.svg" width="44" height="44" alt=""><h1>LifeMile</h1></div>
  <nav aria-label="Walk files">
    <button id="open">${icon('open')}Open</button>
    <button id="save">${icon('save')}Save file</button>
    <button id="print">${icon('print')}Print</button>
    <input type="file" hidden id="file" accept=".json,application/json">
  </nav>
</header>
<main>
  <div id="error" role="alert" hidden></div>
  <div id="online" role="status" hidden></div>
  <div class="intro">
    <h2>Walk through your years</h2>
    <div class="bookTools"><span id="example">Program-made example</span><button id="new">New walk</button><button id="undoChange" hidden>Undo last change</button></div>
  </div>
  <section id="stage" aria-label="Walk through your memories">
    <div class="scene">
      <div id="landscape" aria-hidden="true"></div>
      <div id="postcard">
        <div id="picture"></div>
        <div class="caption" aria-live="polite">
          <strong id="memoryYear"></strong>
          <p id="caption"></p>
        </div>
      </div>
      <div id="trail"></div>
    </div>
    <div class="controls">
      <div class="counter"><output id="year" for="slider"></output><span id="distance"></span></div>
      <div class="slider">
        <div class="track"><div id="ticks"></div>
          <input id="slider" type="range" min="0" max="10000" step="1" aria-label="Walk at home">
        </div>
        <div class="ends"><span id="begin"></span><span id="end"></span></div>
      </div>
      <div class="arrows">
        <button id="prev" aria-label="Previous memory">${icon('left')}</button>
        <button id="next" aria-label="Next memory">${icon('right')}</button>
      </div>
      <button class="primary" id="walk"></button>
    </div>
    <ol id="recent" aria-label="Just passed"></ol>
    <div id="tracking" hidden>
      <p id="signal" role="status"></p>
      <button id="reset">Return to start</button>
      <p>Keep your screen on. Location can stop while the screen is locked.</p>
    </div>
  </section>
  <div id="notice" role="status" hidden></div>
  <div id="warning" role="status" hidden></div>
  <div class="arrive">
    <label><input type="checkbox" id="speak">Read memories aloud</label>
    <label><input type="checkbox" id="buzz">Vibrate on arrival</label>
  </div>
  <div id="voiceError" role="status" hidden></div>
  <div id="buzzError" role="status" hidden></div>
  <section id="setup" aria-label="Plan your walk">
    <div class="memories">
      <div class="sectionHead">
        <h2>Memories</h2>
        <button id="add" class="dark">${icon('plus')}Add memory</button>
      </div>
      <ol id="cards"></ol>
    </div>
    <div class="settings">
      <div class="sectionHead">
        <h2 id="routeTitle"></h2>
        <button id="path">${icon('path')}Change path</button>
      </div>
      <div class="stats">
        <canvas id="sketch" width="184" height="128" aria-label="Path with current position"></canvas>
        <div><strong id="scale"></strong><span id="pace"></span></div>
      </div>
      <p id="at"></p>
      <form id="dates">
        <label>Start year<input type="number" id="start" required></label>
        <button>Set year</button>
      </form>
      <details id="give">
        <summary>Give this walk as a gift</summary>
        <form id="letter">
          <label>Greeting<textarea id="greeting" maxlength="600" rows="4" required></textarea></label>
          <p>The greeting opens first. Your gift includes the route and any photos.</p>
          <div class="actions">
            <button type="button" id="forget">Remove greeting</button>
            <button class="primary" id="wrap">Save gift file</button>
          </div>
        </form>
      </details>
    </div>
  </section>
</main>
<footer>
  <details id="help">
    <summary>How it works</summary>
    <ol>
      <li>Choose New walk, set a first year and add memories.</li>
      <li>Draw or record your path, or open a GPX file.</li>
      <li>Start at the first point and leave the screen on. At home, move the slider.</li>
    </ol>
  </details>
  <p>Save a file to keep your photos. Browsers can clear local storage. Your file includes your path and photos.</p>
  <details>
    <summary>Privacy &amp; map credits</summary>
    <p>Words, photos, GPX files and GPS readings stay here. Speech uses an on-device voice. Opening the map sends the area in view and your IP address to OpenFreeMap. Following your location can reveal the area around you. No account or tracking.</p>
    <p>The illustrated trail shows time. Choose a safe path you know.</p>
  </details>
  <div class="links"><a href="https://github.com/Deadlymind/lifemile">GitHub</a><a href="https://deadlymind.com/en/loadout">Loadout</a></div>
</footer>
<dialog id="editor" aria-labelledby="editTitle">
  <div class="sectionHead"><h2 id="editTitle"></h2>${closeButton}</div>
  <p class="storage" role="alert"></p>
  <form id="memoryForm">
    <label>Year<input type="number" id="date" required></label>
    <label>A few words<textarea id="words" required maxlength="160" rows="3"></textarea></label>
    <label>Photo (optional)<input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label>
    <div id="preview"></div>
    <button type="button" id="removePhoto">Remove photo</button>
    <button type="button" id="undoPhoto" hidden>Undo photo change</button>
    <p id="photoError" role="alert"></p>
    <div class="actions"><button type="button" id="delete">Delete memory</button><button class="primary" id="keep">Save memory</button></div>
  </form>
</dialog>
<dialog id="planner" aria-labelledby="planTitle">
  <div class="sectionHead"><h2 id="planTitle">Choose your path</h2>${closeButton}</div>
  <p class="storage" role="alert"></p>
  <p id="mapHelp"></p>
  <div class="actions">
    <button id="locate">${icon('location')}My location</button>
    <button id="pickPath">Open GPX</button>
    <input id="gpx" type="file" hidden accept=".gpx,application/gpx+xml">
    <button id="record" class="dark"></button>
  </div>
  <div class="map">
    <canvas id="map" tabindex="0" aria-label="Path drawing map" aria-describedby="mapHelp"></canvas>
    <div class="zoom"><button id="in" aria-label="Zoom in">+</button><button id="out" aria-label="Zoom out">−</button></div>
    <button id="centre" aria-label="Add centre point">+ Point</button>
  </div>
  <small class="credit"><a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></small>
  <p role="status" id="mapStatus"></p><button id="retry">Retry map</button>
  <details id="coords">
    <summary>Go to coordinates</summary>
    <form id="centreForm">
      <label>Latitude<input type="number" id="lat" min="-85" max="85" step="any" required></label>
      <label>Longitude<input type="number" id="lng" min="-180" max="180" step="any" required></label>
      <button>Go</button>
    </form>
  </details>
  <div class="actions">
    <output id="points"></output>
    <button id="undo">Undo</button>
    <button id="restorePath" hidden>Restore points</button>
    <button id="clear">Clear</button>
  </div>
  <p id="pathError" role="status"></p>
  <div class="actions">
    <button id="discard">Discard draft</button>
    <button class="primary" id="apply">Use path</button>
  </div>
</dialog>
<dialog id="gift" aria-labelledby="giftTitle">
  <div class="sectionHead"><h2 id="giftTitle">A walk for you</h2>${closeButton}</div>
  <p id="greetingText" dir="auto"></p>
  <button class="primary" id="unwrap">Open this walk</button>
</dialog>
<div id="paper">
  <h2>LifeMile</h2>
  <p id="paperGift" dir="auto"></p>
  <p id="paperTitle"></p>
  <figure>
    <canvas id="paperMap" width="1300" height="660"></canvas>
    <figcaption>North is up. The dark dot marks the start.</figcaption>
  </figure>
  <table><thead><tr><th>Metres from start</th><th>Year</th><th>Memory</th></tr></thead><tbody></tbody></table>
</div>
`
