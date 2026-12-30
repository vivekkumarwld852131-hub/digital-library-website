import seed from '../data/catalogue-seed.json'
import { catalogueSupabase as supabase } from './supabase'

export type Department = { id: string; name: string }
export type Subject = { id: string; name: string }
export type CopyStatus = 'available' | 'issued' | 'reserved'
export type BookCopy = { id: string; book_id: string; status: CopyStatus }
export type CatalogueBook = {
  id: string; title: string; authors: string[]; description: string; topics: string[];
  department_ids: string[]; subject_ids: string[]; semester: number | null;
  publisher: string | null; isbn: string | null; cover_url: string | null;
  is_demo: boolean; featured: boolean; new_arrival: boolean; book_of_week: boolean
}
export type Catalogue = { books: CatalogueBook[]; departments: Department[]; subjects: Subject[]; copies: BookCopy[] }
const slug = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const subjects = [...new Map(seed.books.flatMap(b => b.subjects.map(name => [slug(name), { id: slug(name), name }] as const))).values()]
const initial: Catalogue = {
  departments: seed.departments, subjects, copies: [],
  books: seed.books.map(b => ({ ...b, subject_ids: b.subjects.map(slug) }))
}
const localKey = 'sce-catalogue-edits-v1'

export async function loadCatalogue(): Promise<Catalogue> {
  if (!supabase) {
    try {
      const edits = JSON.parse(localStorage.getItem(localKey) || '{}') as Record<string, CatalogueBook>
      return { ...initial, books: initial.books.map(b => edits[b.id] || b) }
    } catch { return initial }
  }
  const client = supabase
  async function rows(table: string, columns: string, order: string): Promise<Record<string, unknown>[]> {
    const result: Record<string, unknown>[] = []
    for (let start = 0; ; start += 1000) {
      const { data, error } = await client.from(table).select(columns).order(order).range(start, start + 999)
      if (error) throw new Error(error.message)
      const batch = (data || []) as unknown as Record<string, unknown>[]
      result.push(...batch)
      if (batch.length < 1000) break
    }
    return result
  }
  const [bookRows, departments, subjectRows, bd, bs, copies] = await Promise.all([
    rows('books', 'id,title,authors,description,topics,semester,publisher,isbn,cover_url,is_demo,featured,new_arrival,book_of_week', 'id'),
    rows('departments', 'id,name', 'id'), rows('subjects', 'id,name', 'id'),
    rows('book_departments', 'book_id,department_id', 'book_id'),
    rows('book_subjects', 'book_id,subject_id', 'book_id'),
    rows('book_copies', 'id,book_id,status', 'id')
  ])
  return {
    departments: departments as Department[], subjects: subjectRows as Subject[], copies: copies as BookCopy[],
    books: bookRows.map(b => ({
      ...b,
      department_ids: bd.filter(x => x.book_id === b.id).map(x => x.department_id),
      subject_ids: bs.filter(x => x.book_id === b.id).map(x => x.subject_id)
    }) as CatalogueBook)
  }
}

export async function saveCatalogueBook(book: CatalogueBook): Promise<void> {
  if (!supabase) {
    const edits = JSON.parse(localStorage.getItem(localKey) || '{}') as Record<string, CatalogueBook>
    if (book.book_of_week) {
      const catalogue = await loadCatalogue()
      for (const b of catalogue.books) if (b.id !== book.id && b.book_of_week) edits[b.id] = { ...b, book_of_week: false }
    }
    edits[book.id] = book
    localStorage.setItem(localKey, JSON.stringify(edits))
    return
  }
  const { error } = await supabase.rpc('save_catalogue_book', {
    p_book: book, p_departments: book.department_ids, p_subjects: book.subject_ids
  })
  if (error) throw new Error(error.message)
}

export function copyCounts(bookId: string, copies: BookCopy[]) {
  const records = copies.filter(c => c.book_id === bookId)
  return records.length ? {
    total: records.length,
    available: records.filter(c => c.status === 'available').length,
    issued: records.filter(c => c.status === 'issued').length,
    reserved: records.filter(c => c.status === 'reserved').length
  } : null
}

