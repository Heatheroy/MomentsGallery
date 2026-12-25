import {identitySettings} from '../../../lib/identity';
export const dynamic = 'force-dynamic';
export async function GET() {
  return Response.json({auth0: identitySettings()}, {headers:{
    'Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff'
  }});
}
