-- Catalogue counts reflect recorded data, not physical inventory.
select d.name as department, count(distinct b.id) as demo_books
from public.departments d
left join public.book_departments bd on bd.department_id = d.id
left join public.books b on b.id = bd.book_id and b.is_demo
group by d.id, d.name
order by d.name;

select count(*) as demo_books from public.books where is_demo;

