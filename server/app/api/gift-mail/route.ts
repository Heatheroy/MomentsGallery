// Retired. Never accept a recipient, read a payload or contact a provider.
export const dynamic = 'force-dynamic';
export function GET() {
  return Response.json({enabled:false}, {headers:{'Cache-Control':'no-store'}});
}
export function POST() {
  return Response.json({error:'邮件代发已关闭。'}, {status:410});
}
