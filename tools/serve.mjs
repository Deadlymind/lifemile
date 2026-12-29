import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

const root = new URL('../',import.meta.url)
const types = {html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',
  woff2:'font/woff2',txt:'text/plain'}
createServer(async (req,res) => {
  const name = req.url.split('?')[0].slice(1) || 'index.html'
  try {
    if (!/^(index\.html|404\.html|icon\.svg|style\.css|sw\.js|(?:src|fonts)\/[\w.-]+)$/.test(name)) throw Error()
    const body = await readFile(new URL(name,root))
    res.writeHead(200,{'Content-Type':types[name.split('.').at(-1)],'Cache-Control':'no-cache'})
    res.end(body)
  } catch {
    res.writeHead(404,{'Content-Type':'text/html'})
    res.end(await readFile(new URL('404.html',root)))
  }
}).listen(4405,'127.0.0.1', () => console.log('LifeMile at http://127.0.0.1:4405/'))
