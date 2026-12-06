const { createClient } = require("@supabase/supabase-js");

function createOfflineSupabaseClient() {
  const offlineError = new Error("Supabase environment variables are not configured; running in offline fallback mode.");

  const createQueryBuilder = () => {
    const builder = new Proxy(() => builder, {
      get(_target, prop) {
        if (prop === "then") {
          return (resolve) => resolve({ data: null, error: offlineError });
        }
        return () => builder;
      },
    });
    return builder;
  };

  return {
    isConfigured: false,
    from: () => createQueryBuilder(),
  };
}

function createConfiguredSupabaseClient() {
  const url = (process.env.SUPABASE_URL || "").trim();
  const key = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!url || !key) {
    return createOfflineSupabaseClient();
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return createOfflineSupabaseClient();
    }
  } catch {
    return createOfflineSupabaseClient();
  }

  return createClient(url, key);
}

const supabase = createConfiguredSupabaseClient();

module.exports = supabase;
