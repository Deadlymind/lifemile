import {modern} from './frame.mjs'

export const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-'+name+'"/></svg>'
const closeButton = '<div class="frame dialogTools"><label>'+icon('globe')+'<select data-dialog-language></select></label><button type="button" class="close" data-label="close">'+icon('close')+'</button></div>'

export const page = `
<a class="skip" href="#stage" data-text="skip"></a>
<header>
  <div class="brand"><img src="./icon.svg" width="44" height="44" alt=""><h1 data-text="brand"></h1></div>
  <nav data-label="files">
    <button id="open">${icon('open')}<span data-text="open"></span></button>
    <button id="save">${icon('save')}<span data-text="save"></span></button>
    <button id="print">${icon('print')}<span data-text="print"></span></button>
    <input type="file" hidden id="file" accept=".json,application/json">
  </nav>
  <div class="frame">
    <a href="?look=${modern?'classic':'new-kept'}" data-switch>${icon('switch')}<span data-text="${modern?'classicDesign':'newDesign'}"></span></a>
    <label>${icon('globe')}<select data-language></select></label>
    ${modern?'<button data-theme-toggle>'+icon('sun')+icon('night')+'</button>':''}
  </div>
</header>
<main>
  <div id="error" role="alert" hidden></div>
  <div id="online" role="status" hidden></div>
  <div class="intro">
    <div><h2 data-text="tagline"></h2>${modern?'<p data-text="intro"></p>':''}</div>
    <div class="bookTools"><span id="example" data-text="example"></span><button id="new" data-text="newButton"></button><button id="undoChange" hidden data-text="undoChange"></button></div>
  </div>
  <section id="stage" tabindex="-1" data-label="stage">
    <div class="scene">
      <div class="terrain"><div id="landscape" aria-hidden="true"></div>
        <div id="trail" dir="ltr"></div>
        ${modern?'<span class="atlasLabel" data-text="atlas"></span>':''}
      </div>
      <div id="postcard">
        <div id="picture"></div>
        <div class="caption" aria-live="polite">
          <strong id="memoryYear"></strong>
          <p id="caption" dir="auto"></p>
        </div>
      </div>
    </div>
    <div class="controls">
      <div class="counter"><output id="year" for="slider"></output><span id="distance"></span></div>
      <div class="slider" dir="ltr">
        <div class="track"><div id="ticks"></div>
          <input id="slider" type="range" min="0" max="10000" step="1" data-label="slider">
        </div>
        <div class="ends"><span id="begin"></span><span id="end"></span></div>
      </div>
      <div class="arrows" dir="ltr">
        <button id="prev" data-label="previous">${icon('left')}</button>
        <button id="next" data-label="nextButton">${icon('right')}</button>
      </div>
      <button class="primary" id="walk"></button>
    </div>
    <ol id="recent" data-label="recent"></ol>
    <div id="tracking" hidden>
      <p id="signal" role="status"></p>
      <button id="reset" data-text="reset"></button>
      <p data-text="keepScreen"></p>
    </div>
  </section>
  <div id="notice" role="status" hidden></div>
  <div id="warning" role="status" hidden></div>
  <div class="arrive">
    <label><input type="checkbox" id="speak"><span data-text="speak"></span></label>
    <label><input type="checkbox" id="buzz"><span data-text="buzz"></span></label>
  </div>
  <div id="voiceError" role="status" hidden></div>
  <div id="buzzError" role="status" hidden></div>
  <section id="setup" data-label="setup">
    <div class="memories">
      <div class="sectionHead">
        <h2 data-text="memories"></h2>
        <button id="add" class="dark">${icon('plus')}<span data-text="add"></span></button>
      </div>
      <ol id="cards"></ol>
    </div>
    <div class="settings">
      <div class="sectionHead">
        <h2 id="routeTitle"></h2>
        <button id="path">${icon('path')}<span data-text="path"></span></button>
      </div>
      <div class="stats">
        <canvas id="sketch" width="184" height="128" data-label="sketch"></canvas>
        <div><strong id="scale"></strong><span id="pace"></span></div>
      </div>
      <p id="at"></p>
      <form id="dates">
        <label><span data-text="startYear"></span><input type="number" id="start" required></label>
        <button data-text="setYear"></button>
      </form>
      <details id="give">
        <summary data-text="give"></summary>
        <form id="letter">
          <label><span data-text="greeting"></span><textarea id="greeting" dir="auto" maxlength="600" rows="4" required></textarea></label>
          <p data-text="giftHelp"></p>
          <div class="actions">
            <button type="button" id="forget" data-text="forget"></button>
            <button class="primary" id="wrap" data-text="wrap"></button>
          </div>
        </form>
      </details>
    </div>
  </section>
</main>
<footer>
  <details id="help">
    <summary data-text="help"></summary>
    <ol>
      <li data-text="stepOne"></li>
      <li data-text="stepTwo"></li>
      <li data-text="stepThree"></li>
    </ol>
  </details>
  <p data-text="backup"></p>
  <details>
    <summary data-text="privacy"></summary>
    <p data-text="privacyBody"></p>
    <p data-text="safety"></p>
    <p data-text="designNote"></p>
  </details>
  <div class="links"><a href="https://github.com/Deadlymind/lifemile" data-text="github"></a><a href="https://deadlymind.com/en/loadout" data-text="loadout"></a></div>
</footer>
<dialog id="editor" aria-labelledby="editTitle">
  <div class="sectionHead"><h2 id="editTitle"></h2>${closeButton}</div>
  <p class="storage" role="alert"></p>
  <form id="memoryForm">
    <label><span data-text="yearLabel"></span><input type="number" id="date" required></label>
    <label><span data-text="caption"></span><textarea id="words" dir="auto" required maxlength="160" rows="3"></textarea></label>
    <label class="pictureInput">${icon('plus')}<span data-text="photoLabel"></span><input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label>
    <div id="preview"></div>
    <button type="button" id="removePhoto" data-text="removePhoto"></button>
    <button type="button" id="undoPhoto" hidden data-text="undoPhoto"></button>
    <p id="photoError" role="alert"></p>
    <div class="actions"><button type="button" id="delete" data-text="deleteButton"></button><button class="primary" id="keep" data-text="keep"></button></div>
  </form>
</dialog>
<dialog id="planner" aria-labelledby="planTitle">
  <div class="sectionHead"><h2 id="planTitle" data-text="choosePath"></h2>${closeButton}</div>
  <p class="storage" role="alert"></p>
  <p id="mapHelp"></p>
  <div class="actions">
    <button id="locate">${icon('location')}<span data-text="locate"></span></button>
    <button id="pickPath" data-text="gpx"></button>
    <input id="gpx" type="file" hidden accept=".gpx,application/gpx+xml">
    <button id="record" class="dark"></button>
  </div>
  <div class="map" data-map>
    <canvas id="map" tabindex="0" data-label="map" aria-describedby="mapHelp"></canvas>
    <div class="zoom"><button id="in" data-label="zoomIn">+</button><button id="out" data-label="zoomOut">−</button></div>
    <button id="centre" data-label="centreLabel" data-text="centre"></button>
  </div>
  <small class="credit"><a href="https://openfreemap.org" data-text="openFreeMap"></a> · <a href="https://openmaptiles.org/" data-text="openMapTiles"></a> · <a href="https://www.openstreetmap.org/copyright" data-text="contributors"></a></small>
  <p role="status" id="mapStatus"></p><button id="retry" data-text="retry"></button>
  <details id="coords">
    <summary data-text="coordinates"></summary>
    <form id="centreForm">
      <label><span data-text="lat"></span><input type="number" id="lat" min="-85" max="85" step="any" required></label>
      <label><span data-text="lng"></span><input type="number" id="lng" min="-180" max="180" step="any" required></label>
      <button data-text="go"></button>
    </form>
  </details>
  <div class="actions">
    <output id="points"></output>
    <button id="undo" data-text="undo"></button>
    <button id="restorePath" hidden data-text="restore"></button>
    <button id="clear" data-text="clear"></button>
  </div>
  <p id="pathError" role="status"></p>
  <div class="actions">
    <button id="discard" data-text="discard"></button>
    <button class="primary" id="apply" data-text="apply"></button>
  </div>
</dialog>
<dialog id="gift" aria-labelledby="giftTitle">
  <div class="sectionHead"><h2 id="giftTitle" data-text="gift"></h2>${closeButton}</div>
  <p id="greetingText" dir="auto"></p>
  <button class="primary" id="unwrap" data-text="unwrap"></button>
</dialog>
<div id="paper">
  <h2 data-text="brand"></h2>
  <p id="paperGift" dir="auto"></p>
  <p id="paperTitle"></p>
  <figure>
    <canvas id="paperMap" width="1300" height="660"></canvas>
    <figcaption data-text="routeKey"></figcaption>
  </figure>
  <table><thead><tr><th data-text="metresColumn"></th><th data-text="yearLabel"></th><th data-text="memory"></th></tr></thead><tbody></tbody></table>
</div>
`
