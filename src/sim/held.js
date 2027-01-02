/* The strength of a people is every grown man and woman of it weighed one by one; in a world of forty peoples their neighbours ask
   for it a thousand times in one moment, and the picture stands still meanwhile. In play, picture after picture, the answer is kept
   for a heartbeat (HOLD seconds of the world). At a direct call (a check, a panel, a god's word) and in fast forward it is weighed anew. */
const Held={HOLD:1.5,m:new Map(),W:null,on(){return DV.moving&&Slices.live()}};
{const P=War.power;War.power=function(t){if(!t||!Held.on())return P.apply(this,arguments);if(Held.W!==W){Held.W=W;Held.m.clear()}const h=Held.m.get(t.id),n=t.members.size;
  if(h&&h.t===t&&h.n===n&&W.time>=h.at&&W.time-h.at<Held.HOLD)return h.v;const v=P.apply(this,arguments);Held.m.set(t.id,{t,n,at:W.time,v});return v}}
