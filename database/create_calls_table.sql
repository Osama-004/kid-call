create extension if not exists pgcrypto;

create table public.calls (
    id uuid primary key default gen_random_uuid(),

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    kid_id bigint not null
        references public.kids(id)
        on delete cascade,

    timestamp timestamptz not null default now()
);