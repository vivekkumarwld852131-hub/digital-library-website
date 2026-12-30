import { readFile, access } from 'node:fs/promises'
import assert from 'node:assert/strict'
const root = new URL('../', import.meta.url)
const { departments, books } = JSON.parse(await readFile(new URL('src/data/catalogue-seed.json', root), 'utf8'))
assert.equal(departments.length, 7)
assert.equal(books.length, 42)
assert.equal(new Set(books.map(b => b.id)).size, 42)
for (const d of departments) {
  const count = books.filter(b => b.department_ids.includes(d.id)).length
  assert.equal(count, 6, d.name)
  console.log(d.name + ': ' + count)
}
for (const b of books) {
  assert.equal(b.is_demo, true)
  assert.ok(b.title && b.authors.length && b.subjects.length && b.topics.length)
  assert.equal(b.semester, null)
  assert.equal(b.publisher, null)
  assert.equal(b.isbn, null)
  if (b.cover_url) await access(new URL('public' + b.cover_url, root))
}
console.log('Verified 42 demo books, seven departments and all local cover files.')

