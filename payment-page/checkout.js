function payment(search, config) {
 const q = new URLSearchParams(search), amount=q.get("a"), month=q.get("m");
 if (!config || !config.name?.trim() || !/^[A-Za-z0-9._-]+@[A-Za-z0-9.-]+$/.test(config.upi)) return null;
 if (!/^\d{1,6}(\.\d{1,2})?$/.test(amount) || Number(amount)<=0 || !/^20\d\d-(0[1-9]|1[012])$/.test(month)) return null;
 const params = new URLSearchParams({pa:config.upi,pn:config.name,am:Number(amount).toFixed(2),cu:"INR",tn:"Cable "+month});
 return {month,amount,href:"upi://pay?"+params.toString().replace(/\+/g,"%20")};
}
if(typeof window==="undefined") module.exports=payment;
else {
 const el=id=>document.getElementById(id), config=window.merchantConfig;
 const demo=config?.live!==true || config?.upi==="demo@invalid";
 const bill=payment(location.search || (demo?"?a=350&m="+new Date().toLocaleDateString("sv-SE").slice(0,7):""),config);
 if(bill){
  el("fee").textContent=Number(bill.amount).toLocaleString("en-IN",{style:"currency",currency:"INR"});
  el("period").textContent=new Date(bill.month+"-01T12:00:00").toLocaleString("en-IN",{month:"long",year:"numeric"});
  el("merchant").textContent=config.name;
  el("address").textContent=config.upi;
  if(demo){
   el("pay").textContent="Demo only � Payments disabled";
   el("pay").style.cursor="default";
   el("copy").hidden=true;
   el("instructions").textContent="Preview only. Payments are disabled.";
  }else{
  el("pay").href=bill.href;
  el("gpay").href=bill.href.replace("upi://","intent://")+"#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end";
  el("gpay").hidden=false;
  let attempted=false;
  const check=()=>{if(attempted)el("returned").hidden=false;};
  el("gpay").onclick=el("pay").onclick=()=>{attempted=true;check();};
  window.addEventListener("pageshow",check);
  document.addEventListener("visibilitychange",check);
  el("copy").onclick=async()=>{
   try{await navigator.clipboard.writeText(config.upi);el("copy").textContent="UPI ID copied";}
   catch{el("copy").textContent="Select the UPI ID above to copy";}
  };
  }
  el("error").hidden=true;
  el("checkout").hidden=false;
 } else if(!location.search && !demo){
  el("entry").hidden=false;
  el("month").value=new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"}).slice(0,7);
  el("error").hidden=true;
 } else if(config?.upi) el("error").textContent="This link is incomplete. Ask your cable operator for a new payment link.";
}


