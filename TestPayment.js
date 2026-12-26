const p=require('./payment-page/checkout'),assert=require('assert'),c={name:'Test Cable',upi:'test@example'},q='?a=350&m=2026-12';
assert(!p(q,{}));
assert(!p('?a=-1&m=2026-12',c));
assert(!p('?a=1&m=2026-13',c));
const u=new URL(p(q+'&pa=other',c).href);
assert.equal(u.searchParams.get('pa'),c.upi);
assert.equal(u.searchParams.get('am'),'350.00');
console.log('payment checks passed');
const vm=require('vm'),fs=require('fs');
for(const search of ['',q]){
 const elements={},ctx={window:{addEventListener(){}},location:{search},URLSearchParams,document:{addEventListener(){},getElementById:id=>elements[id]??={style:{}}}};
 for(const file of ['merchant','checkout'])vm.runInNewContext(fs.readFileSync('payment-page/'+file+'.js','utf8'),ctx);
 if(!search)assert.equal(elements.entry.hidden,false);
 else {
  assert(elements.pay.href.startsWith("upi://pay?"));
  assert(elements.gpay.href.includes("package=com.google.android.apps.nbu.paisa.user;"));
  assert(elements.fee.textContent.includes("350"));
  elements.gpay.onclick();
  assert.equal(elements.returned.hidden,false);
 }
}
console.log('Live links and unverified return state checked');
const preview={window:{}};
vm.runInNewContext(fs.readFileSync('payment-page/merchant.js','utf8'),preview);
const recipient=new URL(p(q,preview.window.merchantConfig).href);
assert.equal(recipient.searchParams.get('pn'),'SRI MURUGAN VISION');
assert.equal(recipient.searchParams.get('pa'),'6383272220@UPI');
