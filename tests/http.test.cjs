const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { NextRequest } = require('next/server');
const { load } = require('./helpers.cjs');
const backendUrls = load('src/lib/api/backend-url.ts');
const clientAddress = load('src/lib/api/client-address.ts');

test('BFF refreshes after rejection without replaying mutations, hides cookies and rejects cross-origin requests', async () => {
  const originalUrl=process.env.BACKEND_INTERNAL_URL;
  const calls=[];let token='expired';let stored=0;
  const server=http.createServer(async (req,res)=>{
    let body='';for await(const chunk of req)body+=chunk;
    calls.push({url:req.url,method:req.method,headers:req.headers,body});
    res.setHeader('Content-Type','application/json');
    if(req.url==='/api/auth/refresh')return res.end(JSON.stringify({accessToken:'valid',refreshToken:'rotated'}));
    if(req.headers.authorization!=='Bearer valid'){res.statusCode=401;return res.end('{}');}
    res.setHeader('Set-Cookie','upstream=not-forwarded');
    if(req.url==='/api/content/articles/export.csv'){
      res.setHeader('Content-Type','text/csv; charset=utf-8');
      res.setHeader('Content-Disposition','attachment; filename="iranplaza-articles.csv"');
      return res.end(Buffer.from('\uFEFF"عنوان مقاله","دسته‌بندی‌ها"\r\n','utf8'));
    }
    res.end(JSON.stringify({ok:true}));
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  process.env.BACKEND_INTERNAL_URL='http://127.0.0.1:'+server.address().port;
  const cookies={ getAccessTokenCookie:async()=>token,getRefreshTokenCookie:async()=>'old-refresh',clearAuthCookies:async()=>{},setAuthCookies:async data=>{token=data.accessToken;stored++;} };
  const {refreshSession}=load('src/lib/auth/refresh-session.ts',{'./cookies':cookies,'./verify-access-token':{verifyAccessToken:async value=>value==='valid'?{sub:'user_1',userType:'CUSTOMER'}:null},'@/lib/api/backend-url':backendUrls});
  const route=load('src/app/api/backend/[...path]/route.ts',{'@/lib/auth/cookies':cookies,'@/lib/auth/refresh-session':{refreshSession},'@/lib/auth/same-origin':load('src/lib/auth/same-origin.ts'),'@/lib/api/backend-url':backendUrls,'@/lib/api/client-address':clientAddress});
  try {
    const response=await route.POST(new NextRequest('http://frontend.invalid/api/backend/probe?q=1',{method:'POST',headers:{origin:'http://frontend.invalid',cookie:'private=secret',authorization:'Bearer forged','Content-Type':'application/json'},body:'{"step":1}'}),{params:Promise.resolve({path:['probe']})});
    assert.equal(response.status,401);assert.equal(stored,1);
    const mutations=calls.filter(c=>c.url==='/api/probe?q=1');assert.equal(mutations.length,1);
    assert.equal(mutations[0].headers.cookie,undefined);assert.equal(mutations[0].headers.authorization,'Bearer expired');
    assert.equal(response.headers.get('set-cookie'),null);assert.equal(response.headers.get('cache-control'),'private, no-store');
    const rejected=await route.POST(new NextRequest('http://frontend.invalid/api/backend/probe',{method:'POST',headers:{origin:'http://evil.invalid'}}),{params:Promise.resolve({path:['probe']})});
    assert.equal(rejected.status,403);assert.equal(calls.length,2);
    token='expired';
    const read=await route.GET(new NextRequest('http://frontend.invalid/api/backend/probe',{headers:{'x-forwarded-for':'5.202.138.212, 185.239.1.100','x-iranplaza-client-ip':'203.0.113.99'}}),{params:Promise.resolve({path:['probe']})});
    assert.equal(read.status,200);assert.deepEqual(await read.json(),{ok:true});
    assert.equal(calls.filter(call=>call.url==='/api/probe'&&call.method==='GET').length,2);
    const forwardedReads=calls.filter(call=>call.url==='/api/probe'&&call.method==='GET');
    assert.equal(forwardedReads[0].headers['x-iranplaza-client-ip'],'5.202.138.212');
    assert.equal(forwardedReads[1].headers['x-iranplaza-client-ip'],'5.202.138.212');
    assert.equal(stored,2);assert.equal(read.headers.get('set-cookie'),null);
    const csv=await route.GET(new NextRequest('http://frontend.invalid/api/backend/content/articles/export.csv'),{params:Promise.resolve({path:['content','articles','export.csv']})});
    assert.equal(csv.status,200);assert.equal(csv.headers.get('content-disposition'),'attachment; filename="iranplaza-articles.csv"');
    assert.match(csv.headers.get('content-type'),/^text\/csv;\s*charset=utf-8$/i);
    const csvBody=Buffer.from(await csv.arrayBuffer());assert.equal(csvBody.subarray(0,3).toString('hex'),'efbbbf');
    const invalid=await route.GET(new NextRequest('http://frontend.invalid/api/backend/probe'),{params:Promise.resolve({path:['..','private']})});assert.equal(invalid.status,400);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));if(originalUrl===undefined)delete process.env.BACKEND_INTERNAL_URL;else process.env.BACKEND_INTERNAL_URL=originalUrl;}
});

test('tracking proxy keeps one first-party visitor across requests and strips spoofed headers', async () => {
  const previousUrl=process.env.BACKEND_INTERNAL_URL, originalFetch=global.fetch;
  const visitor='c76c58df-9489-4dad-8ae6-5e21ad06e359';
  const calls=[];
  process.env.BACKEND_INTERNAL_URL='http://backend.invalid';
  global.fetch=async (url,options)=>{calls.push({url,headers:options.headers});return Response.json({queued:true});};
  const route=load('src/app/api/backend/[...path]/route.ts',{
    '@/lib/auth/cookies':{getAccessTokenCookie:async()=>undefined},
    '@/lib/auth/refresh-session':{refreshSession:async()=>({success:false,status:401})},
    '@/lib/auth/same-origin':load('src/lib/auth/same-origin.ts'),
    '@/lib/api/backend-url':backendUrls,
    '@/lib/api/client-address':clientAddress,
  });
  const post=(cookie)=>route.POST(new NextRequest('http://frontend.invalid/api/backend/tracking/events',{
    method:'POST',headers:{origin:'http://frontend.invalid','Content-Type':'application/json',
      'x-iranplaza-visitor-id':'00000000-0000-4000-8000-000000000000',...(cookie?{cookie}:{})},
    body:JSON.stringify({sessionId:visitor,businessId:'business-1',type:'VIEW_BUSINESS'}),
  }),{params:Promise.resolve({path:['tracking','events']})});
  try {
    const first=await post();
    assert.equal(first.status,200);
    assert.match(first.headers.get('set-cookie'),new RegExp(`iranplaza_visitor=${visitor}`));
    assert.match(first.headers.get('set-cookie'),/HttpOnly/i);
    assert.equal(calls[0].headers.get('x-iranplaza-visitor-id'),visitor);
    assert.equal(calls[0].headers.get('cookie'),null);
    const second=await post(`iranplaza_visitor=${visitor}`);
    assert.equal(second.headers.get('set-cookie'),null);
    assert.equal(calls[1].headers.get('x-iranplaza-visitor-id'),visitor);
  } finally {
    global.fetch=originalFetch;
    if(previousUrl===undefined)delete process.env.BACKEND_INTERNAL_URL;else process.env.BACKEND_INTERNAL_URL=previousUrl;
  }
});

test('refresh preserves cookies on temporary failures and malformed tokens, clears only authentication rejection', async () => {
  const original=global.fetch,previous=process.env.BACKEND_INTERNAL_URL;let cleared=0,stored=0;
  const cookies={getRefreshTokenCookie:async()=>'refresh',clearAuthCookies:async()=>cleared++,setAuthCookies:async()=>stored++};
  process.env.BACKEND_INTERNAL_URL='http://backend.invalid';
  const {refreshSession}=load('src/lib/auth/refresh-session.ts',{'./cookies':cookies,'./verify-access-token':{verifyAccessToken:async()=>null},'@/lib/api/backend-url':backendUrls});
  try {
    global.fetch=async()=>new Response('{}',{status:503});assert.deepEqual(await refreshSession(),{success:false,status:503});assert.equal(cleared,0);
    global.fetch=async()=>Response.json({accessToken:'bad',refreshToken:'refresh'});assert.deepEqual(await refreshSession(),{success:false,status:503});assert.equal(stored,0);
    global.fetch=async()=>new Response('{}',{status:401});assert.deepEqual(await refreshSession(),{success:false,status:401});assert.equal(cleared,1);
  } finally {global.fetch=original;if(previous===undefined)delete process.env.BACKEND_INTERNAL_URL;else process.env.BACKEND_INTERNAL_URL=previous;}
});

test('invalid action payload fails before any network request', async () => {
  const previous=process.env.BACKEND_INTERNAL_URL,fetchOriginal=global.fetch;let calls=0;
  process.env.BACKEND_INTERNAL_URL='http://backend.invalid';
  const validation=load('src/lib/api/mutation-validation.ts');
  const {actionFetch}=load('src/lib/api/action-fetch.ts',{'./mutation-validation':validation,'./backend-url':backendUrls});
  try {
    global.fetch=async()=>{calls++;return Response.json({});};
    const response=await actionFetch('http://backend.invalid/api/businesses/id/products',{method:'POST',body:JSON.stringify({name:'test',price:-1})});
    assert.equal(response.status,400);assert.equal(calls,0);
  } finally {global.fetch=fetchOriginal;if(previous===undefined)delete process.env.BACKEND_INTERNAL_URL;else process.env.BACKEND_INTERNAL_URL=previous;}
});

test('valid CMS create mutations pass validation and reach the network layer', async () => {
  const previous=process.env.BACKEND_INTERNAL_URL,fetchOriginal=global.fetch;const calls=[];
  process.env.BACKEND_INTERNAL_URL='http://backend.invalid';
  const validation=load('src/lib/api/mutation-validation.ts');
  const {actionFetch}=load('src/lib/api/action-fetch.ts',{'./mutation-validation':validation,'./backend-url':backendUrls});
  try {
    global.fetch=async(url,options)=>{calls.push({url,options});return Response.json({id:'created_1'},{status:201});};
    const article=await actionFetch('http://backend.invalid/api/content/articles',{
      method:'POST',
      body:JSON.stringify({title:'Best restaurants in Shiraz',slug:'best-restaurants-shiraz',excerpt:'A useful guide to restaurants in Shiraz.',bodyBlocks:[]}),
    });
    const category=await actionFetch('http://backend.invalid/api/content/categories',{
      method:'POST',
      body:JSON.stringify({name:'Restaurants',slug:'restaurants'}),
    });
    assert.equal(article.status,201);assert.equal(category.status,201);
    assert.equal(calls.length,2);
    assert.equal(calls[0].url,'http://backend.invalid/api/content/articles');
    assert.equal(calls[1].url,'http://backend.invalid/api/content/categories');
  } finally {global.fetch=fetchOriginal;if(previous===undefined)delete process.env.BACKEND_INTERNAL_URL;else process.env.BACKEND_INTERNAL_URL=previous;}
});

test('editorial author profile mutations pass validation and reach the backend', async () => {
  const previous=process.env.BACKEND_INTERNAL_URL,fetchOriginal=global.fetch;const calls=[];
  process.env.BACKEND_INTERNAL_URL='http://backend.invalid';
  const validation=load('src/lib/api/mutation-validation.ts');
  const {actionFetch}=load('src/lib/api/action-fetch.ts',{'./mutation-validation':validation,'./backend-url':backendUrls});
  try {
    global.fetch=async(url,options)=>{calls.push({url,options});return Response.json({slug:'mohsen'});};
    const response=await actionFetch('http://backend.invalid/api/admin/content/authors/user_admin/profile',{
      method:'POST',
      body:JSON.stringify({slug:'mohsen',displayName:'محسن',bio:'نویسنده ایران پلازا'}),
    });
    assert.equal(response.status,200);
    assert.equal(calls.length,1);
    assert.equal(calls[0].url,'http://backend.invalid/api/admin/content/authors/user_admin/profile');
  } finally {global.fetch=fetchOriginal;if(previous===undefined)delete process.env.BACKEND_INTERNAL_URL;else process.env.BACKEND_INTERNAL_URL=previous;}
});
