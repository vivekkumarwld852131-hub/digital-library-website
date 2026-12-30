// Optional Open Library cover lookup. Only exact title and first-author matches are accepted.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const root = new URL('../', import.meta.url)
const seedUrl = new URL('src/data/catalogue-seed.json', root)
const data = JSON.parse(await readFile(seedUrl, 'utf8'))
const normalize = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
await mkdir(new URL('public/assets/covers/', root), { recursive: true })
let found = 0, failures = 0
for (const book of data.books) {
  if (book.cover_url) continue
  try {
    const url = new URL('https://openlibrary.org/search.json')
    url.search = new URLSearchParams({ title: book.title, author: book.authors[0], fields: 'title,author_name,cover_i', limit: '8' })
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw new Error('Lookup HTTP ' + response.status)
    const result = await response.json()
    const surname = normalize(book.authors[0]).split(' ').at(-1)
    const match = result.docs?.find(d => d.cover_i && normalize(d.title) === normalize(book.title) && d.author_name?.some(a => normalize(a).split(' ').at(-1) === surname))
    if (match) {
      const source = 'https://covers.openlibrary.org/b/id/' + match.cover_i + '-M.jpg?default=false'
      const image = await fetch(source, { signal: AbortSignal.timeout(20000) })
      if (image.ok && image.headers.get('content-type')?.includes('image/')) {
        await writeFile(new URL('public/assets/covers/' + book.id + '.jpg', root), Buffer.from(await image.arrayBuffer()))
        book.cover_url = '/assets/covers/' + book.id + '.jpg'
        book.cover_source = source
        found++
      }
    }
    failures = 0
    console.log(book.title + (book.cover_url ? ' — cover saved' : ' — placeholder'))
  } catch (error) {
    failures++
    console.log(book.title + ' — ' + error.message)
    if (failures >= 3) break
  }
  await writeFile(seedUrl, JSON.stringify(data, null, 2) + '\n')
  await wait(1100)
}
await writeFile(seedUrl, JSON.stringify(data, null, 2) + '\n')
console.log('Saved ' + found + ' matching covers.')

