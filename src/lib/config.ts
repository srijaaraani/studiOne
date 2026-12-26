// Your studiOne Supabase project. Both values are meant to be public:
// the "publishable" key only allows what the database rules allow,
// and those rules let each person see only their own links.
export const SUPABASE_URL = 'https://ddgypxsvvefjmgoawtmg.supabase.co'
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_5VKr8tesvrVo5W10PMVIrA_sKbsiOU1'

export const syncEnabled = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY)
