// One in-memory, two-seat room per code. No match data stored on disk.
export default {
  async fetch(req,env){
    const u = new URL(req.url);
    if(u.pathname==="/health") return new Response("Gully Rush rooms v1");
    const route=/^\/v1\/([A-HJ-NP-Z2-9]{8})\/(host|guest)$/.exec(u.pathname);
    if(!route || req.headers.get("Upgrade")?.toLowerCase()!=="websocket")return new Response("Room not found",{status:404});
    if(!["https://playforme.dpdns.org","https://www.playforme.dpdns.org"].includes(req.headers.get("Origin")))
      return new Response("Invalid origin",{status:403});
    return env.ROOMS.get(env.ROOMS.idFromName(route[1])).fetch(req);
  }
};
export class FightRoom {
  constructor(ctx){this.ctx=ctx;this.rates=new Map()}
  fetch(req){
    const [client,server]=Object.values(new WebSocketPair());
    const side=new URL(req.url).pathname.endsWith("/host")?"host":"guest";
    const other=this.ctx.getWebSockets("host")[0];
    if(this.ctx.getWebSockets(side).length || (side==="guest" && (!other || other.readyState!==1))){
      server.accept();server.close(4001,"Room missing or busy");
    }else{
      this.ctx.acceptWebSocket(server,[side]);
      server.serializeAttachment({side,start:Date.now()});
      if(side==="host")server.send("waiting");
      else {server.send("paired");other.send("paired")}
    }
    return new Response(null,{status:101,webSocket:client});
  }
  webSocketMessage(ws,raw){
    const {side,start}=ws.deserializeAttachment();
    const now=Date.now();
    let rate=this.rates.get(ws);
    if(!rate || now-rate.since>=1000)this.rates.set(ws,rate={since:now,n:0});
    if(typeof raw!=="string" || raw.length>(side==="host"?16384:512) || ++rate.n>120 || now-start>3600000)
      return this.end(ws,4002,"Room limit");
    let d;
    try{d=JSON.parse(raw)}catch{return this.end(ws,4003,"Invalid packet")}
    if(!d || typeof d!=="object" || Array.isArray(d))return;
    if(side==="guest" && !(d.ping || d.vote || d.again || Number.isInteger(d.key)))return;
    const other=this.ctx.getWebSockets(side==="guest"?"host":"guest")[0];
    if(other?.readyState===1)other.send(raw);
  }
  end(ws,code,reason){
    this.rates.delete(ws);
    for(const s of this.ctx.getWebSockets())if(s.readyState===1)s.close(code,reason);
  }
  webSocketClose(ws){this.end(ws,4000,"Player left")}
  webSocketError(ws){this.end(ws,4000,"Connection lost")}
}
