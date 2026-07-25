import { MASTER_PLAN_HTML } from './content';

/**
 * Serves the BatallaOS audit and canonical master plan as a standalone page.
 *
 * This is an internal working document published for reading convenience. It is
 * marked `noindex` so it does not enter search results alongside the firm's
 * public pages.
 */
export const dynamic = 'force-static';

export function GET() {
  return new Response(MASTER_PLAN_HTML, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}
