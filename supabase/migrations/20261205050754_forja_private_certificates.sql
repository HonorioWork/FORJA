create table public.forja_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  institution text not null check (char_length(trim(institution)) between 1 and 160),
  issued_on date not null,
  skills text not null default '' check (char_length(skills) <= 500),
  credential_url text check (char_length(credential_url) <= 1000 and credential_url ~* '^https://'),
  file_extension text check (file_extension in ('pdf','png','jpg')),
  created_at timestamptz not null default now()
);
create index forja_certificates_owner_date on public.forja_certificates(user_id, issued_on desc);
alter table public.forja_certificates enable row level security;
alter table public.forja_certificates force row level security;
revoke all on public.forja_certificates from public, anon, authenticated;
grant select, insert, delete on public.forja_certificates to authenticated;
create policy forja_certificates_read on public.forja_certificates for select to authenticated
  using (user_id = (select auth.uid()));
create policy forja_certificates_create on public.forja_certificates for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy forja_certificates_delete on public.forja_certificates for delete to authenticated
  using (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('forja-certificates','forja-certificates',false,8388608,array['application/pdf','image/png','image/jpeg']);
create policy forja_certificate_files_read on storage.objects for select to authenticated
  using (bucket_id = 'forja-certificates' and split_part(name,'/',1) = (select auth.uid())::text);
create policy forja_certificate_files_create on storage.objects for insert to authenticated
  with check (
    bucket_id = 'forja-certificates' and split_part(name,'/',1) = (select auth.uid())::text
    and exists (
      select 1 from public.forja_certificates c
      where c.user_id = (select auth.uid())
        and name = c.user_id::text || '/' || c.id::text || '.' || c.file_extension
    )
  );
create policy forja_certificate_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'forja-certificates' and split_part(name,'/',1) = (select auth.uid())::text);
