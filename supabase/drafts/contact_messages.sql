-- Draft table definition only. This is not a deployable migration.
-- Do not apply it to a project accepting student submissions until
-- the required private-record access configuration is in place.
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  roll_number text not null check (char_length(btrim(roll_number)) between 1 and 60),
  registration_number text not null check (char_length(btrim(registration_number)) between 1 and 60),
  email text not null check (char_length(btrim(email)) between 3 and 254),
  query_type text not null check (query_type in (
    'Book Availability Inquiry', 'Book Return Appointment', 'Book Reservation',
    'Request a New Book', 'Digital Resources', 'General Query',
    'Technical Support', 'Feedback and Suggestions'
  )),
  message text not null check (char_length(btrim(message)) between 1 and 4000),
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);
create index contact_messages_created_at_idx on public.contact_messages (created_at desc);
