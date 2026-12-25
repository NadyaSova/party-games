import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from './config';

// Star Academy живёт на том же домене и в том же проекте Supabase. Без своего storageKey
// вход в игру затирал бы сессию Star Academy в этом браузере, и наоборот.
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storageKey: 'party-games-auth' },
});
