/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly RENDERER_VITE_APP_ENV: 'development' | 'production';
  readonly RENDERER_VITE_API_BASE_URL: string;
  // How many tills the shop has (default 4).
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
