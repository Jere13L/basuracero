/**
 * Capa de configuración y abstracción de datos para Basura Cero Argentina.
 * Actualmente opera en modo local (localStorage). Cuando se configure Supabase,
 * solo se deben completar SUPABASE_URL y SUPABASE_ANON_KEY y activar USE_SUPABASE = true.
 */
window.BC_SUPABASE_CONFIG = {
  USE_SUPABASE: false,
  SUPABASE_URL: "https://TU-PROYECTO.supabase.co",
  SUPABASE_ANON_KEY: "TU_ANON_KEY_PUBLICA",
  STORAGE_BUCKET: "material-photos"
};
