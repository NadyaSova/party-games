-- «Самозванец»: таблицы и функции игры. Правила — в SPEC.md.
-- Проект Supabase общий со Star Academy: здесь только объекты impostor_* и политика Realtime для них.
-- Репозиторий открытый: слова для игры сюда не записывать.
--
-- Браузер не читает таблицы напрямую, только вызывает функции public.impostor_*.
-- Ошибки: message — текст по-русски для экрана, hint — постоянный код для программы.

create schema if not exists private;
grant usage on schema private to authenticated;

-- ───────────── Таблицы ─────────────

create table public.impostor_hosts (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.impostor_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[ABEKMHPCTYX]{4}$'),
  host_id uuid not null references auth.users (id) on delete cascade,
  phase text not null default 'lobby'
    check (phase in ('lobby', 'clues', 'voting', 'guess', 'result', 'finished')),
  created_at timestamptz not null default now()
);
create index impostor_rooms_host_idx on public.impostor_rooms (host_id);

create table public.impostor_players (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.impostor_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  score integer not null default 0,
  toy integer not null check (toy between 0 and 12),   -- номер в src/logic/toys.ts
  joined_at timestamptz not null default now(),
  unique (room_id, user_id),
  constraint impostor_players_toy_key unique (room_id, toy)
);
create unique index impostor_players_name_idx on public.impostor_players (room_id, lower(name));
create index impostor_players_user_idx on public.impostor_players (user_id);

-- Кого убрал ведущий: в эту комнату им больше нельзя.
create table public.impostor_kicked (
  room_id uuid not null references public.impostor_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (room_id, user_id)
);
create index impostor_kicked_user_idx on public.impostor_kicked (user_id);

-- Общий банк слов на все комнаты. used_at ставится один раз и не сбрасывается.
create table public.impostor_words (
  id bigint generated always as identity primary key,
  word text not null check (word <> ''),
  category text not null check (category <> ''),
  used_at timestamptz
);
create unique index impostor_words_word_idx on public.impostor_words (lower(word));

create table public.impostor_rounds (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.impostor_rooms (id) on delete cascade,
  number integer not null,
  word_id bigint not null references public.impostor_words (id),
  impostor_id bigint references public.impostor_players (id) on delete set null,
  turn_order bigint[] not null,   -- impostor_players.id в порядке подсказок
  outcome text check (outcome in ('not_caught', 'guessed', 'not_guessed', 'cancelled')),
  result jsonb,                   -- снимок для экрана результата: имена, голоса, очки
  created_at timestamptz not null default now(),
  unique (room_id, number)
);
create index impostor_rounds_word_idx on public.impostor_rounds (word_id);
create index impostor_rounds_impostor_idx on public.impostor_rounds (impostor_id);

create table public.impostor_votes (
  round_id bigint not null references public.impostor_rounds (id) on delete cascade,
  voter_id bigint not null references public.impostor_players (id) on delete cascade,
  target_id bigint not null references public.impostor_players (id) on delete cascade,
  primary key (round_id, voter_id),
  check (voter_id <> target_id)
);
create index impostor_votes_voter_idx on public.impostor_votes (voter_id);
create index impostor_votes_target_idx on public.impostor_votes (target_id);

-- RLS без политик и без прав: из браузера таблицы недоступны совсем.
alter table public.impostor_hosts enable row level security;
alter table public.impostor_rooms enable row level security;
alter table public.impostor_players enable row level security;
alter table public.impostor_kicked enable row level security;
alter table public.impostor_words enable row level security;
alter table public.impostor_rounds enable row level security;
alter table public.impostor_votes enable row level security;
revoke all on public.impostor_hosts, public.impostor_rooms, public.impostor_players,
  public.impostor_kicked, public.impostor_words, public.impostor_rounds, public.impostor_votes
  from public, anon, authenticated;

-- ───────────── Внутренние функции (браузеру недоступны) ─────────────

create function private.impostor_fail(p_code text, p_message text) returns void
language plpgsql set search_path = ''
as $$
begin
  raise exception '%', p_message using errcode = 'P0001', hint = p_code;
end $$;

create function private.impostor_uid() returns uuid
language plpgsql stable set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    perform private.impostor_fail('not_signed_in', 'Сначала войди в игру');
  end if;
  return v_uid;
end $$;

-- Имя без лишних пробелов.
create function private.impostor_clean_name(p_name text) returns text
language plpgsql immutable set search_path = ''
as $$
declare
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if v_name = '' then
    perform private.impostor_fail('bad_name', 'Напиши имя');
  elsif char_length(v_name) > 20 then
    perform private.impostor_fail('bad_name', 'Имя длиннее 20 букв');
  end if;
  return v_name;
end $$;

-- Сигнал «состояние изменилось», без данных.
create function private.impostor_notify(p_room uuid) returns void
language sql set search_path = ''
as $$
  select realtime.send('{}'::jsonb, 'changed', 'impostor:' || p_room::text, true)
$$;

-- Блокирует строку комнаты до конца транзакции: двойное нажатие не запустит два раунда.
create function private.impostor_lock_room(p_code text, p_host_only boolean)
returns public.impostor_rooms
language plpgsql set search_path = ''
as $$
declare
  v_uid uuid := private.impostor_uid();
  v_room public.impostor_rooms;
begin
  select * into v_room from public.impostor_rooms
    where code = upper(btrim(p_code)) for update;
  if not found or not exists (
    select 1 from public.impostor_players where room_id = v_room.id and user_id = v_uid
  ) then
    perform private.impostor_fail('not_in_room', 'Тебя нет в этой комнате');
  end if;
  if p_host_only and v_room.host_id <> v_uid then
    perform private.impostor_fail('host_only', 'Это может только ведущий');
  end if;
  return v_room;
end $$;

create function private.impostor_need_phase(p_room public.impostor_rooms, variadic p_phases text[])
returns void
language plpgsql set search_path = ''
as $$
begin
  if p_room.phase <> all (p_phases) then
    perform private.impostor_fail('wrong_phase', 'Сейчас это сделать нельзя: игра уже на другом этапе');
  end if;
end $$;

-- Всё, что можно показать этому пользователю сейчас. Единственное место, где собирается ответ браузеру.
create function private.impostor_view(p_room uuid, p_uid uuid) returns jsonb
language plpgsql stable set search_path = ''
as $$
declare
  v_room public.impostor_rooms;
  v_me public.impostor_players;
  v_round public.impostor_rounds;
  v_state jsonb;
  v_in_round boolean;
begin
  select * into v_room from public.impostor_rooms where id = p_room;
  select * into v_me from public.impostor_players where room_id = p_room and user_id = p_uid;
  if v_me.id is null then
    perform private.impostor_fail('not_in_room', 'Тебя нет в этой комнате');
  end if;
  select * into v_round from public.impostor_rounds
    where room_id = p_room order by number desc limit 1;

  v_state := jsonb_build_object(
    'code', v_room.code,
    'channel', 'impostor:' || v_room.id::text,
    'phase', v_room.phase,
    'me', jsonb_build_object('id', v_me.id, 'name', v_me.name, 'is_host', v_room.host_id = p_uid),
    'players', (
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'score', p.score, 'toy', p.toy, 'is_host', p.user_id = v_room.host_id
      ) order by p.id)
      from public.impostor_players p where p.room_id = p_room)
  );

  if v_room.host_id = p_uid then
    v_state := v_state || jsonb_build_object('words_left',
      (select count(*) from public.impostor_words where used_at is null));
  end if;

  -- Игра завершена: для итогов хватает имён и очков.
  if v_room.phase = 'finished' then
    return v_state;
  end if;

  if v_room.phase = 'lobby' then
    return v_state || jsonb_build_object(
      'round_cancelled', coalesce(v_round.outcome = 'cancelled', false));
  end if;

  v_in_round := v_me.id = any (v_round.turn_order);
  v_state := v_state || jsonb_build_object(
    'round', v_round.number, 'turn_order', to_jsonb(v_round.turn_order), 'in_round', v_in_round);

  if v_room.phase = 'result' then
    return v_state || jsonb_build_object('result', v_round.result);
  end if;

  -- Только своя карточка. Самозванец слова не получает.
  if v_in_round then
    v_state := v_state || jsonb_build_object('card', (
      select case when v_round.impostor_id = v_me.id
        then jsonb_build_object('role', 'impostor', 'category', w.category)
        else jsonb_build_object('role', 'player', 'word', w.word, 'category', w.category) end
      from public.impostor_words w where w.id = v_round.word_id));
  end if;

  if v_room.phase = 'voting' then
    v_state := v_state || jsonb_build_object(
      'voted', (select coalesce(jsonb_agg(voter_id order by voter_id), '[]'::jsonb)
                from public.impostor_votes where round_id = v_round.id),
      'my_vote', (select target_id from public.impostor_votes
                  where round_id = v_round.id and voter_id = v_me.id));
  elsif v_room.phase = 'guess' then
    -- Кого поймали, видят все. Слово и голоса — только в result.
    v_state := v_state || jsonb_build_object('caught', (
      select jsonb_build_object('id', p.id, 'name', p.name)
      from public.impostor_players p where p.id = v_round.impostor_id));
  end if;

  return v_state;
end $$;

-- Начисляет очки и открывает результат. Комната уже заблокирована.
create function private.impostor_finish_round(p_room uuid, p_outcome text) returns void
language plpgsql set search_path = ''
as $$
declare
  v_round public.impostor_rounds;
  v_impostor_points integer := case p_outcome when 'not_caught' then 2 when 'guessed' then 1 else 0 end;
  v_other_points integer := case p_outcome when 'not_caught' then 0 when 'guessed' then 1 else 2 end;
begin
  select * into v_round from public.impostor_rounds
    where room_id = p_room order by number desc limit 1;

  update public.impostor_players
    set score = score + case when id = v_round.impostor_id then v_impostor_points else v_other_points end
    where room_id = p_room and id = any (v_round.turn_order);

  update public.impostor_rounds set
    outcome = p_outcome,
    result = coalesce(v_round.result, '{}'::jsonb) || jsonb_build_object(
      'outcome', p_outcome,
      'word', (select word from public.impostor_words where id = v_round.word_id),
      'impostor', (select jsonb_build_object('id', id, 'name', name)
                   from public.impostor_players where id = v_round.impostor_id),
      'points', (select jsonb_agg(jsonb_build_object(
                   'id', id, 'name', name,
                   'points', case when id = v_round.impostor_id then v_impostor_points else v_other_points end
                 ) order by id)
                 from public.impostor_players where id = any (v_round.turn_order)))
    where id = v_round.id;

  update public.impostor_rooms set phase = 'result' where id = p_room;
end $$;

-- Подсчёт голосов. Пойман, только если у самозванца голосов больше, чем у любого другого.
create function private.impostor_finish_voting(p_room uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  v_round public.impostor_rounds;
  v_for_impostor bigint;
  v_top_other bigint;
begin
  select * into v_round from public.impostor_rounds
    where room_id = p_room order by number desc limit 1;

  select count(*) into v_for_impostor from public.impostor_votes
    where round_id = v_round.id and target_id = v_round.impostor_id;
  select coalesce(max(n), 0) into v_top_other from (
    select count(*) as n from public.impostor_votes
    where round_id = v_round.id and target_id <> v_round.impostor_id group by target_id
  ) t;

  update public.impostor_rounds set result = jsonb_build_object('votes', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'from', a.id, 'from_name', a.name, 'to', b.id, 'to_name', b.name) order by a.id), '[]'::jsonb)
    from public.impostor_votes v
    join public.impostor_players a on a.id = v.voter_id
    join public.impostor_players b on b.id = v.target_id
    where v.round_id = v_round.id))
    where id = v_round.id;

  if v_for_impostor > v_top_other then
    update public.impostor_rooms set phase = 'guess' where id = p_room;
  else
    perform private.impostor_finish_round(p_room, 'not_caught');
  end if;
end $$;

-- Убирает игрока из комнаты. Если убрали самозванца посреди раунда, раунд отменяется без очков.
create function private.impostor_remove_player(p_room uuid, p_player bigint) returns void
language plpgsql set search_path = ''
as $$
declare
  v_phase text;
  v_round public.impostor_rounds;
begin
  select phase into v_phase from public.impostor_rooms where id = p_room for update;
  select * into v_round from public.impostor_rounds
    where room_id = p_room order by number desc limit 1;

  if v_phase in ('clues', 'voting', 'guess') and p_player = any (v_round.turn_order) then
    if v_round.impostor_id = p_player then
      update public.impostor_rounds set outcome = 'cancelled', result = null where id = v_round.id;
      update public.impostor_rooms set phase = 'lobby' where id = p_room;
    else
      update public.impostor_rounds set turn_order = array_remove(turn_order, p_player)
        where id = v_round.id;
    end if;
  end if;

  delete from public.impostor_players where id = p_player and room_id = p_room;

  -- Голоса убранного и голоса за него удалились вместе с ним.
  perform private.impostor_notify(p_room);
end $$;

-- Уборка: комнаты старше суток и анонимные гости старше 30 дней. Пользователей с почтой не трогает.
create function private.impostor_cleanup() returns void
language plpgsql set search_path = '' set lock_timeout = '2s'
as $$
declare
  v_player record;
begin
  delete from public.impostor_rooms where created_at < now() - interval '24 hours';
  for v_player in
    select p.id, p.room_id from public.impostor_players p
    join auth.users u on u.id = p.user_id
    where u.is_anonymous is true and u.created_at < now() - interval '30 days'
  loop
    perform private.impostor_remove_player(v_player.room_id, v_player.id);
  end loop;
  delete from auth.users
    where is_anonymous is true and created_at < now() - interval '30 days';
end $$;

-- Комната для входа: отказывает тем, кого удалила уборка или убрал ведущий.
create function private.impostor_entry_room(p_code text, p_uid uuid, p_lock boolean) returns uuid
language plpgsql set search_path = ''
as $$
declare
  v_room uuid;
begin
  -- Гостя могла удалить уборка, а сессия в браузере осталась.
  if not exists (select 1 from auth.users where id = p_uid) then
    perform private.impostor_fail('user_gone', 'Вход устарел, войди заново');
  end if;

  if p_lock then
    select id into v_room from public.impostor_rooms where code = upper(btrim(p_code)) for update;
  else
    select id into v_room from public.impostor_rooms where code = upper(btrim(p_code));
  end if;
  if v_room is null then
    perform private.impostor_fail('room_not_found', 'Такой комнаты нет');
  end if;

  if exists (select 1 from public.impostor_kicked where room_id = v_room and user_id = p_uid) then
    perform private.impostor_fail('kicked', 'Ведущий убрал тебя из этой комнаты');
  end if;
  return v_room;
end $$;

-- Идёт ли ещё игра, есть ли место и свободно ли имя. Возвращает имя без лишних пробелов.
create function private.impostor_newcomer_name(p_room uuid, p_name text) returns text
language plpgsql stable set search_path = ''
as $$
declare
  v_name text := private.impostor_clean_name(p_name);
begin
  if (select phase from public.impostor_rooms where id = p_room) = 'finished' then
    perform private.impostor_fail('game_over', 'Игра в этой комнате уже закончилась');
  end if;
  if (select count(*) from public.impostor_players where room_id = p_room) >= 12 then
    perform private.impostor_fail('room_full', 'В комнате уже 12 игроков');
  end if;
  if exists (select 1 from public.impostor_players
             where room_id = p_room and lower(name) = lower(v_name)) then
    perform private.impostor_fail('name_taken', 'Это имя уже занято, выбери другое');
  end if;
  return v_name;
end $$;

-- Проверяет, что игрушка свободна. Без выбора (null) даёт любую свободную. Комната уже заблокирована.
create function private.impostor_free_toy(p_room uuid, p_uid uuid, p_toy integer) returns integer
language plpgsql set search_path = ''
as $$
declare
  v_toy integer;
begin
  if p_toy is null then
    select n into v_toy from generate_series(0, 12) n
      where n not in (select toy from public.impostor_players where room_id = p_room)
      order by random() limit 1;
    return v_toy;
  end if;
  if p_toy not between 0 and 12 then
    perform private.impostor_fail('bad_toy', 'Такой игрушки нет');
  end if;
  if exists (select 1 from public.impostor_players
             where room_id = p_room and toy = p_toy and user_id <> p_uid) then
    perform private.impostor_fail('toy_taken', 'Эту игрушку только что забрали. Выбери другую');
  end if;
  return p_toy;
end $$;

revoke execute on function
  private.impostor_fail(text, text),
  private.impostor_uid(),
  private.impostor_clean_name(text),
  private.impostor_notify(uuid),
  private.impostor_lock_room(text, boolean),
  private.impostor_need_phase(public.impostor_rooms, text[]),
  private.impostor_view(uuid, uuid),
  private.impostor_finish_round(uuid, text),
  private.impostor_finish_voting(uuid),
  private.impostor_remove_player(uuid, bigint),
  private.impostor_cleanup(),
  private.impostor_entry_room(text, uuid, boolean),
  private.impostor_newcomer_name(uuid, text),
  private.impostor_free_toy(uuid, uuid, integer)
  from public, anon, authenticated;

-- ───────────── Функции для браузера ─────────────

create function public.impostor_am_i_host() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.impostor_hosts where user_id = (select auth.uid()))
$$;

create function public.impostor_state(code text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := private.impostor_uid();
  v_room uuid;
begin
  select r.id into v_room from public.impostor_rooms r
    where r.code = upper(btrim(impostor_state.code));
  return private.impostor_view(v_room, v_uid);
end $$;

create function public.impostor_create_room(name text, toy integer default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c_letters constant text := 'ABEKMHPCTYX';
  v_uid uuid := private.impostor_uid();
  v_name text;
  v_room uuid;
begin
  if not exists (select 1 from public.impostor_hosts where user_id = v_uid) then
    perform private.impostor_fail('host_only', 'Создать комнату может только ведущий');
  end if;
  v_name := private.impostor_clean_name(impostor_create_room.name);

  -- Сбой уборки не должен мешать создать комнату.
  begin
    perform private.impostor_cleanup();
  exception when others then
    raise warning 'impostor_cleanup: %', sqlerrm;
  end;

  for i in 1..50 loop
    insert into public.impostor_rooms (code, host_id)
      select string_agg(substr(c_letters, 1 + floor(random() * 11)::integer, 1), ''), v_uid
      from generate_series(1, 4)
      on conflict (code) do nothing
      returning id into v_room;
    exit when v_room is not null;
  end loop;
  if v_room is null then
    perform private.impostor_fail('no_code', 'Не получилось создать комнату, попробуй ещё раз');
  end if;

  insert into public.impostor_players (room_id, user_id, name, toy)
    values (v_room, v_uid, v_name, private.impostor_free_toy(v_room, v_uid, impostor_create_room.toy));
  return private.impostor_view(v_room, v_uid);
end $$;

-- Первый шаг входа: проверяет имя и показывает, какие игрушки уже заняты. В комнату ещё не пускает.
create function public.impostor_check_name(code text, name text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := private.impostor_uid();
  v_room uuid := private.impostor_entry_room(code, v_uid, false);
begin
  if not exists (select 1 from public.impostor_players p where p.room_id = v_room and p.user_id = v_uid) then
    perform private.impostor_newcomer_name(v_room, impostor_check_name.name);
  end if;
  return jsonb_build_object('taken_toys', (
    select coalesce(jsonb_agg(p.toy order by p.toy), '[]'::jsonb)
    from public.impostor_players p where p.room_id = v_room and p.user_id <> v_uid));
end $$;

create function public.impostor_join(code text, name text, toy integer default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := private.impostor_uid();
  v_room uuid := private.impostor_entry_room(code, v_uid, true);
  v_name text;
begin
  -- Повторный вход возвращает в игру под прежним именем и с прежней игрушкой.
  if exists (select 1 from public.impostor_players p where p.room_id = v_room and p.user_id = v_uid) then
    return private.impostor_view(v_room, v_uid);
  end if;

  v_name := private.impostor_newcomer_name(v_room, impostor_join.name);
  insert into public.impostor_players (room_id, user_id, name, toy)
    values (v_room, v_uid, v_name, private.impostor_free_toy(v_room, v_uid, impostor_join.toy));
  perform private.impostor_notify(v_room);
  return private.impostor_view(v_room, v_uid);
end $$;

-- Поменять игрушку можно только до начала раунда.
create function public.impostor_set_toy(code text, toy integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, false);
begin
  perform private.impostor_need_phase(v_room, 'lobby');
  if impostor_set_toy.toy is null then
    perform private.impostor_fail('bad_toy', 'Выбери игрушку');
  end if;
  update public.impostor_players p
    set toy = private.impostor_free_toy(v_room.id, auth.uid(), impostor_set_toy.toy)
    where p.room_id = v_room.id and p.user_id = auth.uid();
  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

-- Исправить своё имя можно только между раундами: посреди игры все запутались бы, кто есть кто.
create function public.impostor_rename(code text, name text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, false);
  v_name text := private.impostor_clean_name(impostor_rename.name);
begin
  perform private.impostor_need_phase(v_room, 'lobby', 'result');
  if exists (select 1 from public.impostor_players p
             where p.room_id = v_room.id and p.user_id <> auth.uid() and lower(p.name) = lower(v_name)) then
    perform private.impostor_fail('name_taken', 'Это имя уже занято, выбери другое');
  end if;
  update public.impostor_players p set name = v_name
    where p.room_id = v_room.id and p.user_id = auth.uid();
  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

create function public.impostor_start_round(code text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, true);
  v_players bigint[];
  v_word bigint;
begin
  perform private.impostor_need_phase(v_room, 'lobby', 'result');

  select array_agg(id order by random()) into v_players
    from public.impostor_players where room_id = v_room.id;
  if cardinality(v_players) < 3 then
    perform private.impostor_fail('few_players', 'Нужно минимум 3 игрока');
  end if;

  select id into v_word from public.impostor_words
    where used_at is null order by random() limit 1 for update skip locked;
  if v_word is null then
    perform private.impostor_fail('no_words', 'Слова закончились');
  end if;
  update public.impostor_words set used_at = now() where id = v_word;

  insert into public.impostor_rounds (room_id, number, word_id, impostor_id, turn_order)
    values (
      v_room.id,
      (select coalesce(max(number), 0) + 1 from public.impostor_rounds where room_id = v_room.id),
      v_word,
      v_players[1 + floor(random() * cardinality(v_players))::integer],
      v_players);
  update public.impostor_rooms set phase = 'clues' where id = v_room.id;

  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

create function public.impostor_open_voting(code text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, true);
begin
  perform private.impostor_need_phase(v_room, 'clues');
  update public.impostor_rooms set phase = 'voting' where id = v_room.id;
  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

create function public.impostor_vote(code text, target bigint) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, false);
  v_round public.impostor_rounds;
  v_me bigint;
begin
  perform private.impostor_need_phase(v_room, 'voting');
  select * into v_round from public.impostor_rounds
    where room_id = v_room.id order by number desc limit 1;
  select id into v_me from public.impostor_players
    where room_id = v_room.id and user_id = auth.uid();

  if v_me <> all (v_round.turn_order) then
    perform private.impostor_fail('not_in_round', 'Ты играешь со следующего раунда');
  end if;
  if target = v_me then
    perform private.impostor_fail('bad_target', 'За себя голосовать нельзя');
  end if;
  if target is null or target <> all (v_round.turn_order) then
    perform private.impostor_fail('bad_target', 'Этот игрок не участвует в раунде');
  end if;

  insert into public.impostor_votes (round_id, voter_id, target_id)
    values (v_round.id, v_me, target)
    on conflict (round_id, voter_id) do update set target_id = excluded.target_id;

  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

-- Само голосование не закрывается: итог открывает ведущий, и только когда проголосовали все.
create function public.impostor_close_voting(code text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, true);
  v_round public.impostor_rounds;
begin
  perform private.impostor_need_phase(v_room, 'voting');
  select * into v_round from public.impostor_rounds
    where room_id = v_room.id order by number desc limit 1;
  if (select count(*) from public.impostor_votes where round_id = v_round.id)
     < cardinality(v_round.turn_order) then
    perform private.impostor_fail('votes_missing', 'Ещё не все проголосовали');
  end if;
  perform private.impostor_finish_voting(v_room.id);
  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

create function public.impostor_resolve_guess(code text, guessed boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, true);
begin
  perform private.impostor_need_phase(v_room, 'guess');
  if guessed is null then
    perform private.impostor_fail('bad_guess', 'Отметь, угадал самозванец или нет');
  end if;
  perform private.impostor_finish_round(
    v_room.id, case when guessed then 'guessed' else 'not_guessed' end);
  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

create function public.impostor_kick(code text, player bigint) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, true);
  v_user uuid;
begin
  select user_id into v_user from public.impostor_players
    where id = player and room_id = v_room.id;
  if v_user is null then
    perform private.impostor_fail('bad_target', 'Этого игрока уже нет в комнате');
  end if;
  if v_user = v_room.host_id then
    perform private.impostor_fail('bad_target', 'Ведущего убрать нельзя');
  end if;
  insert into public.impostor_kicked (room_id, user_id) values (v_room.id, v_user);
  perform private.impostor_remove_player(v_room.id, player);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

create function public.impostor_back_to_lobby(code text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, true);
begin
  perform private.impostor_need_phase(v_room, 'result');
  update public.impostor_rooms set phase = 'lobby' where id = v_room.id;
  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

-- Завершает игру насовсем: все видят итоги. Только между раундами и когда у кого-то есть очки.
create function public.impostor_finish_game(code text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_room public.impostor_rooms := private.impostor_lock_room(code, true);
begin
  perform private.impostor_need_phase(v_room, 'lobby', 'result');
  if not exists (select 1 from public.impostor_players where room_id = v_room.id and score > 0) then
    perform private.impostor_fail('no_scores', 'Пока ни у кого нет очков');
  end if;
  update public.impostor_rooms set phase = 'finished' where id = v_room.id;
  perform private.impostor_notify(v_room.id);
  return private.impostor_view(v_room.id, auth.uid());
end $$;

revoke execute on function
  public.impostor_am_i_host(), public.impostor_state(text), public.impostor_create_room(text, integer),
  public.impostor_check_name(text, text), public.impostor_join(text, text, integer),
  public.impostor_set_toy(text, integer), public.impostor_rename(text, text), public.impostor_start_round(text),
  public.impostor_open_voting(text), public.impostor_vote(text, bigint),
  public.impostor_close_voting(text), public.impostor_resolve_guess(text, boolean),
  public.impostor_kick(text, bigint), public.impostor_back_to_lobby(text), public.impostor_finish_game(text)
  from public, anon;
grant execute on function
  public.impostor_am_i_host(), public.impostor_state(text), public.impostor_create_room(text, integer),
  public.impostor_check_name(text, text), public.impostor_join(text, text, integer),
  public.impostor_set_toy(text, integer), public.impostor_rename(text, text), public.impostor_start_round(text),
  public.impostor_open_voting(text), public.impostor_vote(text, bigint),
  public.impostor_close_voting(text), public.impostor_resolve_guess(text, boolean),
  public.impostor_kick(text, bigint), public.impostor_back_to_lobby(text), public.impostor_finish_game(text)
  to authenticated;

-- ───────────── Для администратора ─────────────

-- [{"word": "...", "category": "..."}]. Повторы пропускает. Сами слова не возвращает.
create function public.impostor_add_words(words jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_added integer;
begin
  if jsonb_typeof(words) is distinct from 'array' then
    perform private.impostor_fail('bad_words', 'Нужен массив [{"word": "...", "category": "..."}]');
  end if;
  if exists (
    select 1 from jsonb_array_elements(words) e
    where coalesce(btrim(e ->> 'word'), '') = '' or coalesce(btrim(e ->> 'category'), '') = ''
  ) then
    perform private.impostor_fail('bad_words', 'У каждого слова должны быть word и category');
  end if;

  insert into public.impostor_words (word, category)
    select regexp_replace(btrim(e ->> 'word'), '\s+', ' ', 'g'), btrim(e ->> 'category')
    from jsonb_array_elements(words) e
    on conflict (lower(word)) do nothing;
  get diagnostics v_added = row_count;

  return jsonb_build_object(
    'added', v_added,
    'left', (select count(*) from public.impostor_words where used_at is null));
end $$;
revoke execute on function public.impostor_add_words(jsonb) from public, anon, authenticated;

-- ───────────── Realtime ─────────────

-- Канал impostor:<id комнаты> слушают только её участники. Политики на insert нет:
-- отправлять в канал клиенты не могут, сигналы шлёт только база.
create function private.impostor_can_listen(p_topic text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.impostor_players p
    where p.user_id = (select auth.uid()) and 'impostor:' || p.room_id::text = p_topic)
$$;
revoke execute on function private.impostor_can_listen(text) from public, anon;
grant execute on function private.impostor_can_listen(text) to authenticated;

create policy "impostor: room members listen" on realtime.messages
  for select to authenticated
  using (extension = 'broadcast' and (select private.impostor_can_listen((select realtime.topic()))));

-- ───────────── Ведущий ─────────────

insert into public.impostor_hosts (user_id)
  select user_id from public.learners where alias = 'test'
  on conflict do nothing;
