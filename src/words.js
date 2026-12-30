import {english} from './en.js'

export const locale = 'en'
const preview = typeof location !== 'undefined' && new URL(location.href).searchParams.get('pseudo')==='1'
const mark = s => preview ? '⟦'+s+'⟧' : s
const number = new Intl.NumberFormat(locale,{maximumFractionDigits:1})
const date = new Intl.NumberFormat(locale,{useGrouping:false})
const coordinate = new Intl.NumberFormat(locale,{minimumFractionDigits:5,maximumFractionDigits:5,useGrouping:false})
const plural = new Intl.PluralRules(locale)
const list = new Intl.ListFormat(locale,{type:'unit',style:'short'})
const words = Object.fromEntries(Object.entries(english).map(([key,s])=>[key,Array.isArray(s)?s.map(mark):mark(s)]))

function format(key,values) {
  return words[key].replace(/\{(\w+)\}/g,(_,name)=>{
    if (!Object.hasOwn(values,name)) throw Error(key+' / '+name)
    const value = values[name]
    return typeof value==='number' ? number.format(value) : value
  })
}
function count(key,n,values={}) {
  const form = key+'_'+plural.select(n)
  return format(Object.hasOwn(words,form)?form:key+'_other',{count:n,...values})
}
const year = n => date.format(n)
const metres = d => format('metres',{distance:Math.round(d)})
export const t = {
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

export function translateStatic() {
  for (const [key,prop] of [['text','textContent'],['alt','alt'],['content','content']]) {
    for (const el of document.querySelectorAll('[data-'+key+']')) {
      el[prop]=words[el.dataset[key]]
    }
  }
}
