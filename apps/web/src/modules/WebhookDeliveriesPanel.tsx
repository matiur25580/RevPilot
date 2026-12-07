import {useEffect,useState} from "react";
type Delivery={_id:string;provider:string;providerEventId:string;eventType:string;invoiceId:string;amountPaidMinor:number;currency:string;status:"processing"|"processed"|"mismatch"|"not_applied"|"failed";attempts:number;lastAttemptAt:string;processedAt?:string;lastErrorCode?:string;reconciliationState?:string};
const API="/api";
const money=(amount:number,currency:string)=>new Intl.NumberFormat(undefined,{style:"currency",currency}).format(amount/100);
export default function WebhookDeliveriesPanel({token}:{token:string}){
 const [items,setItems]=useState<Delivery[]>([]),[total,setTotal]=useState(0),[page,setPage]=useState(1),[status,setStatus]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const limit=20;
 async function load(){if(!token)return;setLoading(true);setError("");try{const query=new URLSearchParams({page:String(page),limit:String(limit)});if(status)query.set("status",status);const response=await fetch(API+"/webhooks/deliveries?"+query.toString(),{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(!response.ok)throw new Error(data.error?.message??"Unable to load webhook deliveries");setItems(data.items??[]);setTotal(data.total??0);}catch(e){setError(e instanceof Error?e.message:"Unable to load webhook deliveries");}finally{setLoading(false);}}
 useEffect(()=>{void load();},[token,page,status]);
 if(!token)return null;
 return <section className="webhook-panel" id="webhooks">
  <div className="webhook-heading"><div><h2>Webhook delivery operations</h2><p>Tenant-scoped delivery history, processing attempts and reconciliation outcomes. Raw webhook payloads are not retained.</p></div><button className="secondary" onClick={()=>void load()} disabled={loading}>Refresh</button></div>
  <div className="webhook-controls"><label>Delivery status<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option><option value="processing">Processing</option><option value="processed">Processed</option><option value="mismatch">Mismatch</option><option value="not_applied">Not applied</option><option value="failed">Failed</option></select></label><span>{total} deliveries</span></div>
  {error&&<p className="audit-error">{error}</p>}
  <div className="audit-table-wrap"><table className="audit-table"><thead><tr><th>Provider event</th><th>Invoice</th><th>Payment</th><th>Status</th><th>Attempts</th><th>Last attempt</th><th>Outcome</th></tr></thead><tbody>
   {items.map(item=><tr key={item._id}><td><strong>{item.providerEventId}</strong><br/><small>{item.provider} · {item.eventType}</small></td><td><code>{item.invoiceId}</code></td><td>{money(item.amountPaidMinor,item.currency)}</td><td><span className={"webhook-status "+item.status}>{item.status.replace("_"," ")}</span></td><td>{item.attempts}</td><td>{new Date(item.lastAttemptAt).toLocaleString()}</td><td>{item.reconciliationState??item.lastErrorCode??(item.processedAt?"Completed":"In progress")}</td></tr>)}
   {!items.length&&<tr><td colSpan={7}>{loading?"Loading deliveries…":"No webhook deliveries found."}</td></tr>}
  </tbody></table></div>
  <div className="audit-pagination"><span>Page {page} · {total} total</span><div><button className="secondary" disabled={page<=1||loading} onClick={()=>setPage(v=>v-1)}>Previous</button><button className="secondary" disabled={page*limit>=total||loading} onClick={()=>setPage(v=>v+1)}>Next</button></div></div>
  <p className="webhook-footnote">Failed deliveries are observable here; retry delivery from Stripe after resolving the underlying issue. This dashboard does not replay events or call Stripe APIs.</p>
 </section>;
}
