// IslandRGB | Canvas 2D
(function (root) {
  'use strict';
  const colors = {
    rgb: ['#ff3058','#ff8b31','#ffed4a','#42ff80','#1eeaff','#466aff','#ac52ff','#ff41cc'],
    ice: ['#32ffc4','#40ddff','#506aff','#cb79ff','#4b88ff','#39dfff'],
    dusk: ['#ff4c78','#ff9843','#ffe899','#ff7b58','#ff4785','#c450ff']
  };
  function palette(stops) {
    const result = [];
    for (let i=0; i<600; i++) {
      const k=i*stops.length/600, j=Math.floor(k), a=stops[j], b=stops[(j+1)%stops.length];
      result.push('rgb('+[1,3,5].map(p=>{
        const u=parseInt(a.slice(p,p+2),16), v=parseInt(b.slice(p,p+2),16);
        return Math.round(u+(v-u)*(k-j));
      }).join(',')+')');
    }
    return result;
  }
  const ramps = Object.fromEntries(Object.entries(colors).map(([name,c])=>[name,palette(c)]));
  // Travel clockwise at constant distance along both straights and semicircles.
  function outline(w,h) {
    const r=h/2, s=w-h, arc=Math.PI*r, length=2*(s+arc);
    const points=[], n=Math.ceil(length*1.45);
    for(let i=0;i<n;i++){
      let d=i*length/n;
      if(d<s) points.push([d-s/2,-r]);
      else if(d<s+arc) {
        const t=(d-s)/r;
        points.push([s/2+r*Math.sin(t),-r*Math.cos(t)]);
      } else if(d<2*s+arc) points.push([s/2-(d-s-arc),r]);
      else {
        const t=(d-2*s-arc)/r;
        points.push([-s/2-r*Math.sin(t),r*Math.cos(t)]);
      }
    }
    return points;
  }
  function create(canvas) {
    const ctx=canvas.getContext('2d');
    let key='', points;
    return function draw({w=126,h=37,thickness=2,phase=0,theme='rgb',on=true}={}) {
      const scale=Math.min(3,window.devicePixelRatio||1);
      const width=Math.round(320*scale), height=Math.round(120*scale);
      if(canvas.width!==width || canvas.height!==height) {
        canvas.width=width; canvas.height=height;
      }
      ctx.setTransform(scale,0,0,scale,width/2,height/2);
      ctx.clearRect(-161,-61,322,122);
      const id=[w,h,thickness].join(':');
      if(id!==key) {points=outline(w+thickness,h+thickness); key=id;}
      if(on) {
        const ramp=ramps[theme]||ramps.rgb;
        const offset=Math.round((1-phase%1)*ramp.length);
        ctx.lineCap='round'; ctx.lineWidth=thickness;
        for(let i=0;i<points.length;i++) {
          ctx.strokeStyle=ramp[(Math.floor(i*ramp.length/points.length)+offset)%ramp.length];
          ctx.beginPath(); ctx.moveTo(...points[i]); ctx.lineTo(...points[(i+1)%points.length]); ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.arc((w-h)/2,0,h/2,-Math.PI/2,Math.PI/2);
      ctx.arc(-(w-h)/2,0,h/2,Math.PI/2,3*Math.PI/2);
      ctx.closePath(); ctx.fillStyle='#000'; ctx.fill();
    };
  }
  root.IslandRGB={create};
})(globalThis);
