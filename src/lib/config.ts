// Your studiOne Supabase project. Both values are meant to be public:
// the "publishable" key only allows what the database rules allow,
// and those rules let each person see only their own links.
export const SUPABASE_URL = ''
export const SUPABASE_PUBLISHABLE_KEY = ''

export const syncEnabled = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY)
