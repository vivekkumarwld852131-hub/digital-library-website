import { mkdir, writeFile } from 'node:fs/promises'
const sites = [
  ['chatgpt','https://chatgpt.com/'],['gemini','https://gemini.google.com/'],
  ['claude','https://claude.ai/'],['perplexity','https://www.perplexity.ai/']
]
const root = new URL('../', import.meta.url)
await mkdir(new URL('public/assets/ai/',root),{recursive:true})
const result = {}
for (const [id,site] of sites) {
  try {
    const page = await fetch(site,{ signal:AbortSignal.timeout(15000) })
    const html = page.ok ? await page.text() : ''
    const tags = html.match(/<link\b[^>]*>/gi) || []
    const candidates = tags.filter(tag => /rel=["'][^"']*(?:icon|apple-touch-icon)[^"']*["']/i.test(tag))
      .map(tag => tag.match(/href=["']([^"']+)["']/i)?.[1]?.replaceAll('&amp;','&')).filter(Boolean)
    candidates.push('/favicon.ico')
    for (const candidate of candidates) {
      try {
        const url = new URL(candidate,site)
        if (!['https:'].includes(url.protocol)) continue
        const image = await fetch(url,{signal:AbortSignal.timeout(10000)})
        const type = image.headers.get('content-type') || ''
        if (!image.ok || !type.startsWith('image/')) continue
        const ext = type.includes('svg') ? 'svg' : type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : type.includes('icon') ? 'ico' : type.includes('jpeg') ? 'jpg' : null
        if (!ext) continue
        await writeFile(new URL('public/assets/ai/'+id+'.'+ext,root),Buffer.from(await image.arrayBuffer()))
        result[id] = '/assets/ai/'+id+'.'+ext
        console.log(id+' saved from '+url.origin)
        break
      } catch { /* Try the next official page icon. */ }
    }
  } catch { /* A local fallback is used when the site is unavailable. */ }
}
await writeFile(new URL('src/data/ai-icons.json',root),JSON.stringify(result,null,2)+'\n')

