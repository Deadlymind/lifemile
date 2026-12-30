const preview = typeof location !== 'undefined' && new URL(location.href).searchParams.get('pseudo')==='1'
const mark = s => preview ? '⟦'+s+'⟧' : s
const english = async () => ({lang:'en',words:(await import('./en.js')).english})
const isRTL = lang => lang==='ar' || lang==='ur'

export function makeWords({lang:locale,words:table,forms={}}) {
  const rtl = isRTL(locale)
  const number = new Intl.NumberFormat(locale,{maximumFractionDigits:1})
  const date = new Intl.NumberFormat(locale,{useGrouping:false})
  const coordinate = new Intl.NumberFormat(locale,{minimumFractionDigits:5,maximumFractionDigits:5,useGrouping:false})
  const plural = new Intl.PluralRules(locale)
  const list = new Intl.ListFormat(locale,{type:'unit',style:'short'})
  const words = Object.fromEntries(Object.entries(table).map(([key,s])=>[key,Array.isArray(s)?s.map(mark):mark(s)]))

  function format(key,values,pattern=words[key]) {
    return pattern.replace(/\{(\w+)\}/g,(_,name)=>{
      if (!Object.hasOwn(values,name)) throw Error(key+' / '+name)
      const value = values[name]
      const text=typeof value==='number' ? number.format(value) : value
      return rtl && !['download','narration'].includes(key) &&
        (typeof value==='number' || ['year','latitude','longitude'].includes(name))
          ? '\u2066'+text+'\u2069' : text
    })
  }
  function count(key,n,values={}) {
    const category=plural.select(n)
    const label=key+(category==='one'?'_one':'_other')
    const form=forms[label]?.[category]
    return format(label,{count:n,...values},form?mark(form):words[label])
  }
  const year = n => date.format(n)
  const metres = d => format('metres',{distance:Math.round(d)})
  return {
    ...words, year, metres,
    choice:n=>format('choice',{year:year(n)}),
    editYear:n=>format('editYear',{year:year(n)}),
    lastYear:n=>format('lastYear',{year:year(n)}),
    perYear:distance=>format('perYear',{distance}),
    scale:(n,d)=>count('scale',n,{length:d<1000?metres(d):format('km',{distance:d/1000})}),
    current:(n,d)=>format('current',{year:year(n),distance:metres(d)}),
    location:([lng,lat])=>format('location',{latitude:coordinate.format(lat),longitude:coordinate.format(lng)}),
    startAt:point=>format('startAt',{point}),
    goTo:d=>format('goTo',{length:metres(d)}),
    arrivals:n=>count('arrivals',n),
    reached:n=>format('reached',{arrivals:count('arrivals',n)}),
    next:d=>format('next',{length:metres(Math.max(0,d))}),
    drawn:(n,d)=>count('drawn',n,{length:metres(d)}),
    narration:(n,text)=>format('narration',{year:year(n),text}),
    download:(first,last)=>format('download',{start:year(first),end:year(last)}),
    summary:items=>list.format(items.filter(Boolean))
  }
}

const initial = await globalThis.loadoutWords || await english()
export let locale = initial.lang
export const t = makeWords(initial)

let sequence=0
export async function switchWords(code) {
  const ticket = ++sequence
  let pack
  if (code!=='en') {
    const cancel = new AbortController()
    const timer = setTimeout(()=>cancel.abort(),800)
    try {
      const response = await fetch('/locales/'+code+'.json',{credentials:'omit',signal:cancel.signal})
      const data = await response.json()
      if (response.ok && data.lang===code && data.words) pack = data
    } catch { /* English is available in the offline shell. */ }
    finally { clearTimeout(timer) }
  }
  pack ??= await english()
  if (ticket !== sequence) return false
  locale = pack.lang
  Object.assign(t,makeWords(pack))
  const url = new URL(location.href)
  url.searchParams.set('lang',locale)
  history.replaceState(history.state,'',url)
  if (locale===code) {
    try { localStorage.setItem('loadout.language',locale) } catch {}
  }
  translateStatic()
  try {
    navigator.serviceWorker?.controller?.postMessage({type:'page',look:document.documentElement.dataset.look||'classic',lang:locale})
  } catch {}
  return true
}

export function translateStatic() {
  const root = document.documentElement
  root.lang = locale
  root.dir = isRTL(locale) ? 'rtl' : 'ltr'
  for (const [key,prop] of [['text','textContent'],['alt','alt'],['content','content'],['label','aria-label']]) {
    for (const el of document.querySelectorAll('[data-'+key+']')) {
      const value = t[el.dataset[key]]
      if (prop==='textContent') el.textContent=value
      else el.setAttribute(prop,value)
    }
  }
  const url=new URL('https://lifemile.deadlymind.com/')
  if(root.dataset.look==='new')url.searchParams.set('look','new')
  if(locale!=='en')url.searchParams.set('lang',locale)
  const canonical=document.querySelector('link[rel=canonical]')
  if (canonical) {
    canonical.href=url.href
    document.querySelector('[property="og:url"]').content=url.href
    for(const image of document.querySelectorAll('[property="og:image"],[name="twitter:image"]')) {
      image.content=url.origin+(locale==='en'?'/share.jpg':'/social/'+locale+'.jpg')
    }
  } else {
    const home=document.querySelector('a[data-text="home"]')
    if (home) home.href='/'+url.search
  }
  globalThis.loadoutShow?.()
}
