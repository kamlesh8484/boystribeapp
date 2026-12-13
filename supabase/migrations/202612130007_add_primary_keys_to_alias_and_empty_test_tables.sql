alter table public.admin_login_aliases drop constraint admin_login_aliases_admin_id_unique;
alter table public.admin_login_aliases add constraint admin_login_aliases_pkey primary key (admin_id);
alter table public.test2 add constraint test2_pkey primary key (id);
alter table public.test_boystribe add constraint test_boystribe_pkey primary key (id);
