import { useEffect, useRef } from "react";

const rose = ["#9a4158","#f6b1bc","#ffe4dc","#dd8396","#b5506c","#ffceca","#faafba","#a54c64"];
const palette = {
  paper:["#254a83","#24467c","#19376b","#112956"],
  side:["#0a1b3e","#10264e","#081935"],
  top:["#5877a1","#395989","#284474"],
  silk:rose, loop:["#8c394f","#ef9eaa","#ffded3","#ed9aaa","#b35468","#ffbec5","#9b3a53"],
  fold:["#742c48","#ab4a60","#ed9daa","#872f4b"],
  gilt:["#a37848","#fff2bd","#cda568","#fff1cd"]
};

export function Parcel({opening}: {opening:boolean}) {
  const art = useRef<SVGSVGElement>(null);
  useEffect(()=>{
    const svg = art.current!;
    const halves = Array.from(svg.querySelectorAll(".satin"));
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    let frame = 0;
    const ease = (v:number) => {
      const u = Math.max(0, Math.min(1,v));
      return u*u*(3-2*u);
    };
    function draw(now:number) {
      const time = reduced?.matches ? 0 : now/1000;
      halves.forEach((half,i)=>{
        const elapsed = opening ? (now-start)/1000-i*.09 : 0;
        const pull = ease(elapsed/.82);
        const fall = ease((elapsed-.52)/1.04);
        const wind = (Math.sin(time*1.7+i*3)*4+Math.sin(time*2.6+i)*2)*(1-pull);
        // The knot holds the inner edge until the free end has pulled through.
        const x = 107+wind+39*pull;
        const y = -55+wind+i*8+72*pull;
        const tip = 103+wind*1.8+86*pull;
        const drop = 126+i*27+wind-52*pull+127*fall;
        const paths = half.querySelectorAll("path");
        paths[0].setAttribute("d",`M0 0 C84 10 40 85 ${tip} ${drop} l-24 -1 -9 19 C21 105 66 53 0 12Z`);
        paths[1].setAttribute("d",`M4 5 C77 17 41 91 ${tip-5} ${drop-1}`);
        paths[2].setAttribute("d",`M0 2 C74 24 ${x+25} ${y+69} ${x} ${y+11} Q${x-25} ${y-12} 0 2Z`);
        paths[3].setAttribute("d",`M0 -6 C34 -32 ${x-7} ${y-51} ${x} ${y+11} C${x+12} ${y+48} 78 17 0 9 Q36 -6 0 -6Z`);
        paths[4].setAttribute("d",`M6 0 Q${x-31} ${y-16} ${x-6} ${y+4} Q86 -24 6 0Z`);
        half.setAttribute("transform",`translate(${pull*12+fall*126} ${fall*301}) skewY(${fall*21})`);
        half.setAttribute("opacity",String(1-ease((fall-.45)/.55)));
      });
      if (!reduced?.matches && (!opening || now-start<1800)) frame=requestAnimationFrame(draw);
    }
    draw(start);
    return ()=>cancelAnimationFrame(frame);
  },[opening]);
  return <svg ref={art} viewBox="0 0 440 400" aria-hidden="true" className="parcel">
    <defs>
      <path id="foil-star" d="M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9" fill="url(#gift-gilt)"/>
      <pattern id="night-sky" width="103" height="83" patternUnits="userSpaceOnUse" patternTransform="rotate(13)">
        <g fill="#ffe2a1">
          <circle cx="7" cy="14" r="1.1"/><circle cx="47" cy="9" r=".7"/>
          <circle cx="33" cy="54" r="1.2"/><circle cx="92" cy="60" r=".9"/>
          <circle cx="76" cy="26" r=".8"/><circle cx="22" cy="73" r=".65"/>
        </g>
        <use href="#foil-star" transform="translate(64 51) scale(.55)"/>
      </pattern>
      {Object.entries(palette).map(([id,colors])=>
        <linearGradient id={"gift-"+id} key={id} x2={id==="loop" ? ".23":"1"} y2={id==="loop"?"1":"0"}>
          {colors.map((color,i)=><stop key={i} offset={i/(colors.length-1)} stopColor={color}/>)}
        </linearGradient>)}
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3"/></filter>
      <pattern id="linen" patternUnits="userSpaceOnUse" width="100" height="100">
        <rect width="100" height="100" filter="url(#grain)" opacity=".22"/>
      </pattern>
      <radialGradient id="shade"><stop stopColor="#31405a" stopOpacity=".42"/><stop offset="1" stopColor="#43516c" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="228" cy="337" rx="216" ry="61" fill="url(#shade)"/>
    <ellipse cx="252" cy="353" rx="134" ry="26" fill="url(#shade)"/>
    <path d="M55 142L267 180V368L55 318Z" fill="url(#gift-paper)"/>
    <path d="M267 180L385 121V303L267 368Z" fill="url(#gift-side)"/>
    <path d="M55 142L175 88 385 121 267 186Z" fill="#526782" stroke="#e0edf7" strokeWidth="4"/>
    <path d="M55 142L267 180 385 121V303L267 368 55 318Z" fill="url(#linen)"/>
    <path d="M55 142L267 180 385 121V303L267 368 55 318Z" fill="url(#night-sky)"/>
    <g fill="none" stroke="url(#gift-gilt)" strokeWidth=".85">
      <path d="M55 219Q146 368 267 294Q336 258 385 187"/>
      <path d="M55 282Q151 217 267 334Q326 324 385 245" strokeDasharray="2 4"/>
      <path d="M55 304L267 354 385 289"/>
    </g>
    <use href="#foil-star" x="93" y="267"/>
    <use href="#foil-star" x="242" y="308"/>
    <use href="#foil-star" x="364" y="213"/>
    <path d="M267 182V367" stroke="#98b6dc" opacity=".4"/>
    <path d="M55 309L267 359 385 294" stroke="url(#gift-gilt)" fill="none" strokeWidth="2"/>
    <g className="lid">
      <path d="M47 130L268 178 393 116V164L268 229 47 178Z" fill="url(#gift-paper)"/>
      <path d="M268 178L393 116V164L268 229Z" fill="url(#gift-side)"/>
      <path d="M47 130L173 75 393 116 268 178Z" fill="url(#gift-top)" stroke="#7b96b8"/>
      <path d="M47 130L173 75 393 116 268 178Z" fill="url(#night-sky)"/>
      <path d="M47 130L173 75 393 116V164L268 229 47 178Z" fill="url(#linen)"/>
      <path d="M47 171L268 222 393 157" stroke="url(#gift-gilt)" fill="none" strokeWidth="2"/>
    </g>
    <g className="wraps">
      <path d="M260 91L294 98 175 158 138 150Z M91 111L124 96 350 137 316 154Z" fill="url(#gift-loop)"/>
      <path d="M138 150L175 158V207L174 346 138 338Z" fill="url(#gift-silk)"/>
      <path d="M316 154L350 137V186L348 323 316 341Z" fill="url(#gift-silk)"/>
      <path d="M138 150L175 158M316 154L350 137" stroke="white" strokeOpacity=".6" strokeWidth="3"/>
    </g>
    <ellipse cx="220" cy="129" rx="116" ry="28" fill="url(#shade)" className="tie"/>
    {[1,-1].map(sign=><g key={sign} transform={`translate(220 121) scale(${sign} 1)`}>
      <g className="satin">
        <path d="M0 0C84 10 40 85 103 138l-24 -1 -9 19C21 105 66 53 0 12Z" fill="url(#gift-silk)"/>
        <path d="M4 5C77 17 41 91 98 137" stroke="#ffebe1" strokeOpacity=".75" fill="none"/>
        <path d="M0 2C74 24 132 18 107 -40Q82 -63 0 2Z" fill="url(#gift-fold)"/>
        <path d="M0 -6C34 -32 100 -102 107 -40C119 -3 78 17 0 9Q36 -6 0 -6Z" fill="url(#gift-loop)" stroke="#f8b4bd" strokeWidth=".6"/>
        <path d="M6 0Q76 -67 101 -47Q86 -24 6 0Z" fill="#8b2848" opacity=".43"/>
      </g>
    </g>)}
    <g className="tie">
      <path d="M218 134Q206 190 222 227M226 134Q230 175 222 227" stroke="#e5bd7a" strokeWidth="1.4" fill="none"/>
      <g className="pendant">
        <circle cx="222" cy="228" r="4" fill="none" stroke="#deb16a" strokeWidth="2"/>
        <path d="M222 230L227 242 240 244 230 253 233 266 222 259 210 266 213 253 203 244 217 242Z" fill="url(#gift-gilt)" stroke="#ffe7ac"/>
        <path d="M222 230V250L203 244 213 253 222 250 233 266 230 253 222 250 227 242Z" fill="#a77334" opacity=".55"/>
      </g>
      <path d="M199 104Q220 99 240 106 Q235 123 239 140 Q218 149 200 140 Q205 121 199 104" fill="url(#gift-silk)"/>
    </g>
  </svg>;
}
