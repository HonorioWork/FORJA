grant update (title,institution,issued_on,skills,credential_url) on public.forja_certificates to authenticated;
create policy forja_certificates_edit on public.forja_certificates for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
