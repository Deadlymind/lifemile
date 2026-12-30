import {modern} from './frame.mjs'
import {t} from './words.js'

const entities = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}
const html = Object.fromEntries(Object.entries(t)
  .filter(([,value])=>typeof value==='string')
  .map(([key,value])=>[key,value.replace(/[&<>"]/g,c=>entities[c])]))

export const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-'+name+'"/></svg>'
const closeButton = '<button type="button" class="close" aria-label="'+html.close+'">'+icon('close')+'</button>'

export const page = `
<a class="skip" href="#stage">${html.skip}</a>
<header>
  <div class="brand"><img src="./icon.svg" width="44" height="44" alt=""><h1>${html.brand}</h1></div>
  <nav aria-label="${html.files}">
    <button id="open">${icon('open')}${html.open}</button>
    <button id="save">${icon('save')}${html.save}</button>
    <button id="print">${icon('print')}${html.print}</button>
    <input type="file" hidden id="file" accept=".json,application/json">
  </nav>
  <div class="frame">
    <a href="?look=${modern?'classic':'new-kept'}" data-switch>${icon('switch')}<span>${modern?html.classicDesign:html.newDesign}</span></a>
    <label>${icon('globe')}<select data-language></select></label>
    ${modern?'<button data-theme-toggle>'+icon('sun')+icon('night')+'</button>':''}
  </div>
</header>
<main>
  <div id="error" role="alert" hidden></div>
  <div id="online" role="status" hidden></div>
  <div class="intro">
    <div><h2>${html.tagline}</h2>${modern?'<p>'+html.intro+'</p>':''}</div>
    <div class="bookTools"><span id="example">${html.example}</span><button id="new">${html.newButton}</button><button id="undoChange" hidden>${html.undoChange}</button></div>
  </div>
  <section id="stage" tabindex="-1" aria-label="${html.stage}">
    <div class="scene">
      <div class="terrain"><div id="landscape" aria-hidden="true"></div>
        <div id="trail"></div>
        ${modern?'<span class="atlasLabel">'+html.atlas+'</span>':''}
      </div>
      <div id="postcard">
        <div id="picture"></div>
        <div class="caption" aria-live="polite">
          <strong id="memoryYear"></strong>
          <p id="caption"></p>
        </div>
      </div>
    </div>
    <div class="controls">
      <div class="counter"><output id="year" for="slider"></output><span id="distance"></span></div>
      <div class="slider">
        <div class="track"><div id="ticks"></div>
          <input id="slider" type="range" min="0" max="10000" step="1" aria-label="${html.slider}">
        </div>
        <div class="ends"><span id="begin"></span><span id="end"></span></div>
      </div>
      <div class="arrows">
        <button id="prev" aria-label="${html.previous}">${icon('left')}</button>
        <button id="next" aria-label="${html.nextButton}">${icon('right')}</button>
      </div>
      <button class="primary" id="walk"></button>
    </div>
    <ol id="recent" aria-label="${html.recent}"></ol>
    <div id="tracking" hidden>
      <p id="signal" role="status"></p>
      <button id="reset">${html.reset}</button>
      <p>${html.keepScreen}</p>
    </div>
  </section>
  <div id="notice" role="status" hidden></div>
  <div id="warning" role="status" hidden></div>
  <div class="arrive">
    <label><input type="checkbox" id="speak">${html.speak}</label>
    <label><input type="checkbox" id="buzz">${html.buzz}</label>
  </div>
  <div id="voiceError" role="status" hidden></div>
  <div id="buzzError" role="status" hidden></div>
  <section id="setup" aria-label="${html.setup}">
    <div class="memories">
      <div class="sectionHead">
        <h2>${html.memories}</h2>
        <button id="add" class="dark">${icon('plus')}${html.add}</button>
      </div>
      <ol id="cards"></ol>
    </div>
    <div class="settings">
      <div class="sectionHead">
        <h2 id="routeTitle"></h2>
        <button id="path">${icon('path')}${html.path}</button>
      </div>
      <div class="stats">
        <canvas id="sketch" width="184" height="128" aria-label="${html.sketch}"></canvas>
        <div><strong id="scale"></strong><span id="pace"></span></div>
      </div>
      <p id="at"></p>
      <form id="dates">
        <label>${html.startYear}<input type="number" id="start" required></label>
        <button>${html.setYear}</button>
      </form>
      <details id="give">
        <summary>${html.give}</summary>
        <form id="letter">
          <label>${html.greeting}<textarea id="greeting" maxlength="600" rows="4" required></textarea></label>
          <p>${html.giftHelp}</p>
          <div class="actions">
            <button type="button" id="forget">${html.forget}</button>
            <button class="primary" id="wrap">${html.wrap}</button>
          </div>
        </form>
      </details>
    </div>
  </section>
</main>
<footer>
  <details id="help">
    <summary>${html.help}</summary>
    <ol>
      <li>${html.stepOne}</li>
      <li>${html.stepTwo}</li>
      <li>${html.stepThree}</li>
    </ol>
  </details>
  <p>${html.backup}</p>
  <details>
    <summary>${html.privacy}</summary>
    <p>${html.privacyBody}</p>
    <p>${html.safety}</p>
    <p>${html.designNote}</p>
  </details>
  <div class="links"><a href="https://github.com/Deadlymind/lifemile">${html.github}</a><a href="https://deadlymind.com/en/loadout">${html.loadout}</a></div>
</footer>
<dialog id="editor" aria-labelledby="editTitle">
  <div class="sectionHead"><h2 id="editTitle"></h2>${closeButton}</div>
  <p class="storage" role="alert"></p>
  <form id="memoryForm">
    <label>${html.yearLabel}<input type="number" id="date" required></label>
    <label>${html.caption}<textarea id="words" required maxlength="160" rows="3"></textarea></label>
    <label>${html.photoLabel}<input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label>
    <div id="preview"></div>
    <button type="button" id="removePhoto">${html.removePhoto}</button>
    <button type="button" id="undoPhoto" hidden>${html.undoPhoto}</button>
    <p id="photoError" role="alert"></p>
    <div class="actions"><button type="button" id="delete">${html.deleteButton}</button><button class="primary" id="keep">${html.keep}</button></div>
  </form>
</dialog>
<dialog id="planner" aria-labelledby="planTitle">
  <div class="sectionHead"><h2 id="planTitle">${html.choosePath}</h2>${closeButton}</div>
  <p class="storage" role="alert"></p>
  <p id="mapHelp"></p>
  <div class="actions">
    <button id="locate">${icon('location')}${html.locate}</button>
    <button id="pickPath">${html.gpx}</button>
    <input id="gpx" type="file" hidden accept=".gpx,application/gpx+xml">
    <button id="record" class="dark"></button>
  </div>
  <div class="map">
    <canvas id="map" tabindex="0" aria-label="${html.map}" aria-describedby="mapHelp"></canvas>
    <div class="zoom"><button id="in" aria-label="${html.zoomIn}">+</button><button id="out" aria-label="${html.zoomOut}">−</button></div>
    <button id="centre" aria-label="${html.centreLabel}">${html.centre}</button>
  </div>
  <small class="credit"><a href="https://openfreemap.org">${html.openFreeMap}</a> · <a href="https://openmaptiles.org/">${html.openMapTiles}</a> · <a href="https://www.openstreetmap.org/copyright">${html.contributors}</a></small>
  <p role="status" id="mapStatus"></p><button id="retry">${html.retry}</button>
  <details id="coords">
    <summary>${html.coordinates}</summary>
    <form id="centreForm">
      <label>${html.lat}<input type="number" id="lat" min="-85" max="85" step="any" required></label>
      <label>${html.lng}<input type="number" id="lng" min="-180" max="180" step="any" required></label>
      <button>${html.go}</button>
    </form>
  </details>
  <div class="actions">
    <output id="points"></output>
    <button id="undo">${html.undo}</button>
    <button id="restorePath" hidden>${html.restore}</button>
    <button id="clear">${html.clear}</button>
  </div>
  <p id="pathError" role="status"></p>
  <div class="actions">
    <button id="discard">${html.discard}</button>
    <button class="primary" id="apply">${html.apply}</button>
  </div>
</dialog>
<dialog id="gift" aria-labelledby="giftTitle">
  <div class="sectionHead"><h2 id="giftTitle">${html.gift}</h2>${closeButton}</div>
  <p id="greetingText" dir="auto"></p>
  <button class="primary" id="unwrap">${html.unwrap}</button>
</dialog>
<div id="paper">
  <h2>${html.brand}</h2>
  <p id="paperGift" dir="auto"></p>
  <p id="paperTitle"></p>
  <figure>
    <canvas id="paperMap" width="1300" height="660"></canvas>
    <figcaption>${html.routeKey}</figcaption>
  </figure>
  <table><thead><tr><th>${html.metresColumn}</th><th>${html.yearLabel}</th><th>${html.memory}</th></tr></thead><tbody></tbody></table>
</div>
`
