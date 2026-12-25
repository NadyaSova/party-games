# Самозванец

Игра для компании: у каждого свой телефон, все видят секретное слово, кроме одного игрока.
Сайт: https://nadyasova.github.io/party-games/

Vite + Preact + TypeScript, GitHub Pages, Supabase. Правила и устройство — в `SPEC.md`.

## Запуск на своём компьютере

```
npm install
npm run dev
```

Тесты — `npm test`, сборка — `npm run build`. После пуша в `main` GitHub Actions прогоняет тесты,
собирает сайт и публикует его.

## База

Схема — `supabase/schema.sql`, миграции `impostor_game`,
`impostor_kicked_cannot_rejoin` и `impostor_voting_closed_by_host` в общем проекте Supabase. Браузер не читает таблицы,
только вызывает функции (`supabase.rpc`), все для вошедших пользователей:

| Функция | Кто | Что делает |
|---|---|---|
| `impostor_am_i_host()` | любой | `true`, если это ведущий |
| `impostor_create_room(name)` | ведущий | создаёт комнату и убирает старое |
| `impostor_join(code, name)` | любой | вход; повторный вход возвращает под прежним именем |
| `impostor_state(code)` | участник | всё, что можно показать этому игроку сейчас |
| `impostor_vote(code, target)` | участник раунда | голос, можно менять, пока ведущий не открыл результат |
| `impostor_start_round`, `impostor_open_voting`, `impostor_close_voting`, `impostor_back_to_lobby` `(code)` | ведущий | переходы между фазами; голосование закрывается, только когда проголосовали все |
| `impostor_resolve_guess(code, guessed)` | ведущий | угадал самозванец слово или нет |
| `impostor_kick(code, player)` | ведущий | убирает игрока, вернуться в эту комнату он не сможет |

Все, кроме `impostor_am_i_host`, возвращают состояние комнаты:

- всегда: `code`, `channel`, `phase`, `me` (`id`, `name`, `is_host`), `players` (`id`, `name`, `score`, `is_host`);
  у ведущего ещё `words_left`;
- lobby: `round_cancelled` — последний раунд отменён, потому что убрали самозванца;
- clues, voting, guess, result: `round`, `turn_order` (id игроков), `in_round` (`false` у опоздавших);
- clues, voting, guess: `card` — `{role: 'player', word}` или `{role: 'impostor', category}`; у опоздавших её нет;
- voting: `voted` (id проголосовавших) и `my_vote`;
- guess: `caught` (`id`, `name`) — кого поймали;
- result: `result` — `outcome` (`not_caught`, `guessed`, `not_guessed`), `word`, `impostor`, `votes`, `points`.

Ошибки: `message` — готовый текст для экрана, `hint` — код для программы: `not_signed_in`, `user_gone`,
`host_only`, `not_in_room`, `kicked`, `room_not_found`, `room_full`, `name_taken`, `bad_name`, `few_players`, `no_words`,
`wrong_phase`, `votes_missing`, `not_in_round`, `bad_target`, `bad_guess`, `no_code`.

Realtime: приватный канал из поля `channel`, событие `changed` без данных игры. По нему нужно заново
вызвать `impostor_state`.

Слова добавляет только администратор через `impostor_add_words`. В репозиторий их не записывать.

## Устройство

- `src/api.ts` — вход и вызовы функций базы. Экраны обращаются к базе только через него.
- `src/use-room.ts` — состояние комнаты: сигнал Realtime, возврат на вкладку, восстановление связи, опрос раз в 10 секунд.
- `src/logic/room-sync.ts` — порядок ответов: старый ответ не затирает новый.
- `src/logic/errors.ts` — ошибки базы и входа в виде `GameError` с кодом и текстом для экрана.
- `src/logic/round.ts` — порядок игроков, кто не проголосовал, таблица счёта.
- `src/logic/toys.ts` — какая игрушка у какого игрока.
- `src/art.tsx` — рисунки: игрушки, ветка, шар в маске.
- `src/screens/` — экраны. Комната хранится в адресе (`?room=КОД`), поэтому обновление страницы её не теряет.
  Вход ведущего — `?host` или нажатие на шар.

## Статус

**Шаг 5 (раунд) и новогодний вид написаны 25.12.2026.** Все экраны перерисованы, вход ведущего — через шар или `?host`,
результат голосования открывает ведущий, когда проголосовали все (в настоящей базе уже так).
Проверено тестами и партией на поддельной базе (настоящая схема, выдуманные слова): 360 и 390 px, 12 игроков,
длинные имена, опоздавший, оба исхода голосования.

Не проверено: партия на сайте с настоящей базой и настоящими телефонами.

Дальше — эта проверка и шаг 6: проверка перед вечеринкой.
