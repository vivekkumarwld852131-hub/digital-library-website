-- Smart Book Explorer catalogue. Physical copies are recorded separately.
create table if not exists public.departments (
  id text primary key,
  name text not null
);
create table if not exists public.subjects (
  id text primary key,
  name text not null
);
create table if not exists public.books (
  id text primary key,
  title text not null,
  authors text[] not null default '{}',
  description text not null default '',
  topics text[] not null default '{}',
  semester smallint check (semester between 1 and 8),
  publisher text,
  isbn text,
  cover_url text,
  is_demo boolean not null default true,
  featured boolean not null default false,
  new_arrival boolean not null default false,
  book_of_week boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.book_departments (
  book_id text not null references public.books(id) on delete cascade,
  department_id text not null references public.departments(id),
  primary key (book_id, department_id)
);
create table if not exists public.book_subjects (
  book_id text not null references public.books(id) on delete cascade,
  subject_id text not null references public.subjects(id),
  primary key (book_id, subject_id)
);
create table if not exists public.book_copies (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references public.books(id),
  accession_number text not null unique,
  status text not null check (status in ('available', 'issued', 'reserved')),
  created_at timestamptz not null default now()
);
create index if not exists book_copies_book_id_idx on public.book_copies(book_id);
create index if not exists book_departments_department_idx on public.book_departments(department_id);
create index if not exists book_subjects_subject_idx on public.book_subjects(subject_id);
create unique index if not exists books_one_week_idx on public.books(book_of_week) where book_of_week;

-- Save a catalogue edit and its associations as one database operation.
create or replace function public.save_catalogue_book(p_book jsonb, p_departments text[], p_subjects text[])
returns void language plpgsql as $$
begin
  if not exists (select 1 from public.books where id = p_book->>'id') then
    raise exception 'Book not found';
  end if;
  if (p_book->>'book_of_week')::boolean then
    update public.books set book_of_week = false where book_of_week and id <> p_book->>'id';
  end if;
  update public.books set
    title = p_book->>'title',
    authors = array(select jsonb_array_elements_text(p_book->'authors')),
    description = coalesce(p_book->>'description', ''),
    topics = array(select jsonb_array_elements_text(p_book->'topics')),
    semester = (p_book->>'semester')::smallint,
    publisher = p_book->>'publisher',
    isbn = p_book->>'isbn',
    cover_url = p_book->>'cover_url',
    is_demo = (p_book->>'is_demo')::boolean,
    featured = (p_book->>'featured')::boolean,
    new_arrival = (p_book->>'new_arrival')::boolean,
    book_of_week = (p_book->>'book_of_week')::boolean
  where id = p_book->>'id';
  delete from public.book_departments where book_id = p_book->>'id';
  insert into public.book_departments (book_id, department_id)
    select p_book->>'id', unnest(p_departments);
  delete from public.book_subjects where book_id = p_book->>'id';
  insert into public.book_subjects (book_id, subject_id)
    select p_book->>'id', unnest(p_subjects);
end;
$$;

