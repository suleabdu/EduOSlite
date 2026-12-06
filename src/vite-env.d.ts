/// <reference types="vite/client" />

// Keep the two application-specific Vite variables explicitly typed.
// The reference above supplies Vite's standard browser declarations when
// dependencies are installed; these interfaces make the env contract clear
// to TypeScript in editors and CI as well.
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
