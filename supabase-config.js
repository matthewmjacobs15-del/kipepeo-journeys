window.KIPEPEO_PUBLIC_CONFIG = {
  url: "https://okkxubcrlsmibsjzsnuj.supabase.co",
  anonKey: "sb_publishable_eu-_-Hwiy9xANCPC6ogI5Q_kUDXka8m",
};

window.kipepeoSupabase = null;
window.kipepeoBackendReady = false;

if (
  window.supabase &&
  typeof window.supabase.createClient === "function" &&
  window.KIPEPEO_PUBLIC_CONFIG.url &&
  window.KIPEPEO_PUBLIC_CONFIG.anonKey
) {
  window.kipepeoSupabase = window.supabase.createClient(
    window.KIPEPEO_PUBLIC_CONFIG.url,
    window.KIPEPEO_PUBLIC_CONFIG.anonKey,
    { auth: { persistSession: true, autoRefreshToken: true } },
  );
  window.kipepeoBackendReady = true;
}
