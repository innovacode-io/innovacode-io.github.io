/**
 * The retired custom domain, assembled from parts so this repo never contains it literally.
 */
export const DEAD_HOST = ['innovacode', 'io'].join('.');

/**
 * Matches the retired host in any form (bare, scheme-relative, email, path, www)
 * without tripping on the legitimate `innovacode-io.github.io` or `github.com/innovacode-io`.
 */
export const DEAD_DOMAIN = new RegExp(`(?<![-\\w])${DEAD_HOST.replace('.', '\\.')}(?![-\\w])`, 'i');
