import {getJournalUser, JournalAuthError} from '../../../lib/identity';
import {access} from '../../../lib/pay';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store'};
export async function GET(request:Request) {
  try {
    const me=await getJournalUser(request);
    return Response.json(await access(me?.userId||''), {headers});
  } catch(error) {
    if(error instanceof JournalAuthError) return Response.json({error:error.message},{status:error.status,headers});
    return Response.json({error:'账户服务暂时不可用。'},{status:503,headers});
  }
}
