/**
 * The page's build-time settings, from the committed .env.<mode> files. Vite
 * replaces each one with its literal value, always a string.
 */
interface ImportMetaEnv {
  /**
   * D16: "true" shows the developer menu. Set in .env.staging and
   * .env.development, "false" in .env.production, where a branch on it is
   * removed from the bundle.
   */
  readonly VITE_IS_DEV?: string;
}
