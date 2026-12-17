import "server-only";

/**
 * Public course and blog lists are the same for every visitor, so they are kept in Next's data cache.
 * Admin actions call updateTag() with these after saving; the timer catches changes made anywhere else.
 */
export const PUBLIC_COURSES_TAG = "public-courses";
export const PUBLIC_POSTS_TAG = "public-posts";
export const PUBLIC_CACHE_SECONDS = 300;
