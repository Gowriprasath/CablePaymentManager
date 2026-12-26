const http=require('node:http'), crypto=require('node:crypto');
const {Pool}=require('pg');
const {DATABASE_URL,DESK_KEY,PORT}=process.env;
if(!DATABASE_URL||!DESK_KEY||DESK_KEY.length<24) throw Error('Missing configuration');
const pool=new Pool({connectionString:DATABASE_URL,max:4,connectionTimeoutMillis:15000});
pool.on('error',()=>console.error('Database unavailable'));
const expected=Buffer.from('Bearer '+DESK_KEY);
const limit=8*1024*1024;
function valid(rows){
 if(!rows||typeof rows!=='object'||Array.isArray(rows))return false;
 return Object.entries(rows).every(([phone,row])=>/^\+91[6-9]\d{9}$/.test(phone)
  &&row && typeof row.name==='string' && row.name.trim() && typeof row.rate==='string'
  &&typeof row.text==='string' && typeof row.at==='string'
  &&(!row.at||/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(row.at)));
}
async function handle(req,res){
 const send=(code,data={})=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
 if(req.url==='/healthz')return send(200,{ok:true});
 if(req.url!=='/v1/customers')return send(404);
 const auth=Buffer.from(req.headers.authorization||'');
 if(auth.length!==expected.length||!crypto.timingSafeEqual(auth,expected))return send(401);
 if(req.method==='GET'){
  const {rows}=await pool.query('SELECT version, customers FROM desk WHERE id=1');
  return send(200,rows[0]);
 }
 if(req.method!=='PUT')return send(405);
 let chunks=[],size=0;
 for await(const chunk of req){size+=chunk.length;if(size>limit)return send(413);chunks.push(chunk)}
 let body;
 try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return send(400)}
 if(!body||!Number.isInteger(body.version)||!valid(body.customers))return send(400);
 const {rows}=await pool.query('UPDATE desk SET version=version+1, customers=$1::jsonb, updated_at=now() WHERE id=1 AND version=$2 RETURNING version',[JSON.stringify(body.customers),body.version]);
 if(rows.length)return send(200,rows[0]);
 // A retry after a lost response must not overwrite a newer snapshot.
 const retry=await pool.query('SELECT version FROM desk WHERE id=1 AND customers=$1::jsonb',[JSON.stringify(body.customers)]);
 return retry.rowCount?send(200,retry.rows[0]):send(409);
}
async function start(){
 await pool.query("CREATE TABLE IF NOT EXISTS desk(id integer PRIMARY KEY CHECK(id=1), version bigint NOT NULL, customers jsonb NOT NULL, updated_at timestamptz DEFAULT now()); INSERT INTO desk VALUES(1,0,'{}',now()) ON CONFLICT DO NOTHING");
 http.createServer((req,res)=>handle(req,res).catch(()=>{res.writeHead(503);res.end()})).listen(PORT||10000,'0.0.0.0');
}
start().catch(()=>{console.error('Database initialization failed');process.exit(1)});
