export type AuditPagination={page:number;limit:number;skip:number};
export function normalizeAuditPagination(pageValue:unknown,limitValue:unknown):AuditPagination{
 const parsedPage=typeof pageValue==="string"?Number(pageValue):Number.NaN;
 const parsedLimit=typeof limitValue==="string"?Number(limitValue):Number.NaN;
 const page=Number.isSafeInteger(parsedPage)&&parsedPage>0?parsedPage:1;
 const limit=Number.isSafeInteger(parsedLimit)&&parsedLimit>0?Math.min(parsedLimit,100):20;
 return {page,limit,skip:(page-1)*limit};
}
export function validAuditDateRange(from:Date|undefined,to:Date|undefined){
 return (!from||Number.isFinite(from.getTime()))&&(!to||Number.isFinite(to.getTime()))&&(!from||!to||from.getTime()<=to.getTime());
}
