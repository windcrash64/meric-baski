/**
 * One id per build, evaluated once when the build process loads this module.
 * Pages carry it in <meta name="build">; the router guard in Base.astro uses it
 * to tell that the next page comes from a newer deploy.
 */
export const BUILD_ID: string = (process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 12) || Date.now().toString(36);
