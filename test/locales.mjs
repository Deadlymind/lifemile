import assert from 'node:assert/strict'
import {English,languages,loadPack} from '../tools/packs.mjs'
import {makeWords} from '../src/words.js'

const same = new Set(['brand','status','notFound','github','loadout','openFreeMap','openMapTiles','english','download','centre','lat','lng','metres','km','location','current','narration','drawn_one','drawn_other'])
const slots = (pattern,values) => pattern.replace(/\{(\w+)\}/g,(_,name)=>values[name])
const plain = value => value.replace(/[\u2066-\u2069]/g,'')
let checks=0
for (const lang of languages) {
  const pack=await loadPack(lang)
  const t=makeWords(pack)
  const raw=pack.words
  assert.match(raw.contributors,/^© .*OpenStreetMap/,lang+' map credit')
  if (lang!=='en') {
    for (const [key,value] of Object.entries(raw)) {
      if (!same.has(key)) assert.notEqual(value,English[key],lang+' '+key)
    }
    raw.examples.forEach((value,i)=>assert.notEqual(value,English.examples[i]))
  }
  const number = new Intl.NumberFormat(lang)
  const units = new Intl.NumberFormat(lang,{maximumFractionDigits:1})
  const pr = new Intl.PluralRules(lang)
  const length = slots(raw.metres,{distance:number.format(60)})
  for (const n of [0,1,2,3,4,5,11,12,21,22,24,25,101,102,200]) {
    for (const key of ['arrivals','drawn','scale']) {
      const category=pr.select(n)
      const label=key+(category==='one'?'_one':'_other')
      const pattern=pack.forms?.[label]?.[category]||raw[label]
      assert.equal(plain(t[key](n,60)),slots(pattern,{count:number.format(n),length}))
      checks++
    }
  }
  assert.equal(plain(t.perYear(2000/40)),slots(raw.perYear,{distance:units.format(50)}))
  assert.equal(plain(t.metres(1734.8)),slots(raw.metres,{distance:number.format(1735)}))
  assert.equal(t.narration(2020,'🎉'),slots(raw.narration,{year:t.year(2020),text:'🎉'}))
  assert(t.download(1985,2020).endsWith('.json'))
}
console.log(languages.length,'languages passed with',checks,'counts plus narration, downloads and distances')
