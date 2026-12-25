// Deliberately dormant until the merchant configures Vibe Pay. No client-side
// purchase decisions. The server must query nowpaydirect.purchase.consult
// for the same product and signed-in customer again after a hosted return.
export type Entitlement = {allowed:boolean; status:'unconfigured'|'active'|'purchase_required'|'denied'; url?:string};
export interface NowPayProvider {
  consult(buyer:string,product:string):Promise<{decision:'ALLOW'|'PURCHASE_REQUIRED'|'DENY';purchase_url?:string}>;
}
export async function access(user:string,provider?:NowPayProvider,product?:string):Promise<Entitlement>{
 if(!provider||!product||!user)return {allowed:false,status:'unconfigured'};
 const result=await provider.consult(user,product);
 if(result.decision==='ALLOW')return {allowed:true,status:'active'};
 if(result.decision==='PURCHASE_REQUIRED'&&result.purchase_url){
  const u=new URL(result.purchase_url);
  if(u.protocol==='https:'&&u.hostname.endsWith('.alipay.com'))return {allowed:false,status:'purchase_required',url:u.href};
 }
 return {allowed:false,status:'denied'};
}
