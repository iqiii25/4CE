// Koneksi Supabase (aman dipublik: publishable key, bukan secret key)
const SUPABASE_URL = 'https://sydccccbjoxnjwvdulhd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_dqbO_tPOKNgfRgjltR-HGw_YaI5a2wv';
window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
