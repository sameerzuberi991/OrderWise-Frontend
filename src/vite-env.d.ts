/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the FastAPI backend. Defaults to http://localhost:8000. */
  readonly VITE_API_URL?: string;
  /** Base URL of the legacy Node prototype. Defaults to http://localhost:3001. */
  readonly VITE_LEGACY_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
