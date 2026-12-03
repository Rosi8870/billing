import{r as n,j as t,h as w,C as g}from"./index-_xckPC0A.js";function j({value:d,onChange:x,options:l=[],placeholder:f="Select",variant:u="form"}){const s=n.useRef(null),m=n.useRef(null),[r,i]=n.useState(!1),[a,b]=n.useState({top:0,left:0,width:0}),c=l.find(e=>e.value===d);n.useEffect(()=>{if(!r||!s.current)return;const e=s.current.getBoundingClientRect();b({top:e.bottom+4,left:e.left,width:e.width})},[r]),n.useEffect(()=>{if(!r)return;const e=o=>{!s.current?.contains(o.target)&&!m.current?.contains(o.target)&&i(!1)};return document.addEventListener("mousedown",e),()=>document.removeEventListener("mousedown",e)},[r]);const h=u==="table"?`
        h-9 px-2.5 text-sm rounded-lg
        bg-[#09090b]
        border border-white/10
        hover:border-white/25
      `:`
        h-11 px-3.5 text-sm rounded-xl
        bg-[#09090b]
        border border-white/10
        hover:border-white/25
      `;return t.jsxs(t.Fragment,{children:[t.jsxs("button",{ref:s,type:"button",onClick:()=>i(e=>!e),className:`
          w-full flex items-center justify-between text-left
          text-zinc-100 transition
          ${h}
          ${r?"border-amber-400 ring-2 ring-amber-400/15":""}
        `,children:[t.jsx("span",{className:`truncate ${c?"font-medium":"text-zinc-500"}`,children:c?c.label:f}),t.jsx(g,{size:15,className:`text-zinc-400 transition ${r?"rotate-180 text-white":""}`})]}),r&&w.createPortal(t.jsxs("div",{ref:m,style:{top:a.top,left:a.left,width:a.width},className:`
              fixed z-[10000]
              rounded-xl border border-white/10
              bg-[#121216] shadow-2xl
              max-h-60 overflow-y-auto p-1
              text-sm
            `,children:[l.map(e=>{const o=e.value===d;return t.jsx("button",{onClick:()=>{x(e.value),i(!1)},className:`
                    w-full px-3 py-2 text-left rounded-lg transition
                    ${o?"bg-amber-400/15 text-amber-300 font-semibold":"text-zinc-300 hover:bg-white/[0.06]"}
                  `,children:e.label},e.value)}),l.length===0&&t.jsx("div",{className:"px-3 py-2 text-sm text-zinc-500",children:"No options"})]}),document.body)]})}export{j as D};
