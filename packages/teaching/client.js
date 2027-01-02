window.__ModuleLoader__.load({
  id: '@local/dsh-teaching-preset',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } = React;
    const { MarkdownText } = require('@deepseek-ai/dsh-client-ui-primitives/client');
    const MD_LABELS = { code: { copyLabel: '复制', copiedLabel: '已复制' }, footnotes: '脚注' };

    // ---------- shared visual tokens ----------
    const CSS = [
      ".tch-root{--tch-text:var(--dsw-alias-label-primary,#111827);--tch-text2:var(--dsw-alias-label-secondary,#6b7280);--tch-text3:var(--dsw-alias-label-tertiary,#9ca3af);--tch-border:var(--dsw-alias-border-default,rgba(17,24,39,.12));--tch-border2:var(--dsw-alias-border-secondary,rgba(17,24,39,.08));--tch-bg:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base,#fff));--tch-bg2:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.05));--tch-fill:var(--dsw-alias-fill-tsp-secondary,rgba(127,127,127,.08));--tch-accent:var(--dsw-alias-brand-primary,#4d6bfe);color:var(--tch-text);font-family:inherit;}",
      ".tch-card{box-sizing:border-box;width:100%;margin:10px 0;padding:16px 18px;border:1px solid var(--tch-border);border-radius:18px;background:var(--tch-bg);color:var(--tch-text);font-family:inherit;box-shadow:0 1px 2px rgba(0,0,0,.03);animation:tch-pop .34s cubic-bezier(.34,1.4,.64,1) both;overflow:hidden;}",
      "@media(max-width:640px){.tch-card{padding:18px 16px;border-radius:16px;}}",
      ".tch-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;}",
      ".tch-title{font-size:18px;font-weight:800;line-height:1.3;margin:0;letter-spacing:-.01em;}",
      ".tch-sub{font-size:13px;color:var(--tch-text2);line-height:1.5;}",
      ".tch-pill{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:600;line-height:1.45;white-space:nowrap;border:1px solid color-mix(in srgb,var(--pill,#8b95a5) 28%,transparent);background:color-mix(in srgb,var(--pill,#8b95a5) 14%,transparent);color:color-mix(in srgb,var(--pill,#8b95a5) 64%,var(--tch-text));transition:transform .2s cubic-bezier(.34,1.56,.64,1),filter .16s ease,background .16s ease;}",
      ".tch-pill:hover{transform:translateY(-2px) scale(1.06);filter:brightness(1.04);}",
      ".tch-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 14px;border:1px solid var(--tch-border);border-radius:10px;font-family:inherit;font-size:13.5px;font-weight:700;line-height:1.4;cursor:pointer;user-select:none;background:transparent;color:var(--tch-text);transition:transform .2s cubic-bezier(.34,1.56,.64,1),background .16s ease,box-shadow .16s ease,border-color .16s ease,opacity .16s ease;}",
      ".tch-btn:hover:not(:disabled){transform:translateY(-2px) scale(1.015);background:var(--tch-bg2);border-color:var(--tch-border);box-shadow:0 4px 12px rgba(0,0,0,.06);}",
      ".tch-btn:active:not(:disabled){transform:translateY(0) scale(.97);}",
      ".tch-btn:disabled{opacity:.38;cursor:not-allowed;}",
      ".tch-btn.primary{background:var(--tch-text);color:var(--tch-bg);border-color:transparent;}",
      ".tch-btn.primary:hover:not(:disabled){background:var(--tch-text);opacity:.88;border-color:transparent;}",
      ".tch-btn.ghost{background:transparent;border-color:var(--tch-border);}",
      ".tch-btn.block{width:100%;padding:9px 14px;border-radius:11px;font-size:14px;font-weight:750;}",
      ".tch-opts{display:flex;flex-direction:column;gap:0;margin:2px 0 0;}",
      ".tch-opt{display:flex;align-items:center;gap:10px;padding:3px 6px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14.5px;line-height:1.45;text-align:left;cursor:pointer;width:100%;transition:background .16s ease,transform .18s cubic-bezier(.2,.8,.2,1);}",
      ".tch-opt:hover:not(:disabled){background:var(--tch-fill);transform:translateX(3px);}",
      ".tch-opt:disabled{cursor:default;transform:none;}",
      ".tch-opt:disabled:hover{background:transparent;transform:none;}",
      ".tch-dot{width:16px;height:16px;border-radius:50%;border:1.5px solid var(--tch-text3);flex:none;margin-top:0;display:grid;place-items:center;background:transparent;transition:transform .22s cubic-bezier(.34,1.56,.64,1),border-color .16s ease,background .16s ease;}",
      ".tch-opt:hover:not(:disabled) .tch-dot{transform:scale(1.1);border-color:var(--tch-text2);}",
      ".tch-dot i{display:block;width:8px;height:8px;border-radius:50%;background:var(--tch-text);transform:scale(0);opacity:0;transition:transform .22s cubic-bezier(.34,1.56,.64,1),opacity .14s ease,background-color .16s ease;}",
      ".tch-opt.sel .tch-dot{border-color:var(--tch-text);transform:scale(1.04);}",
      ".tch-opt.sel .tch-dot i{transform:scale(1);opacity:1;background:var(--tch-text);}",
      ".tch-opt.ok .tch-dot{border-color:#1a9c6b;}",
      ".tch-opt.ok .tch-dot i{background:#1a9c6b;}",
      ".tch-opt.bad .tch-dot{border-color:#e5484d;}",
      ".tch-opt.bad .tch-dot i{background:#e5484d;}",
      ".tch-opt-label{flex:1;min-width:0;line-height:1.55;overflow-wrap:anywhere;}",
      ".tch-qtext{min-width:0;max-width:100%;overflow-wrap:anywhere;line-height:1.5;}",
      ".tch-md{display:inline;}",
      ".tch-md>div{display:inline;font:inherit;color:inherit;line-height:inherit;}",
      ".tch-md>div>p{display:inline;margin:0;}",
      ".tch-md-block{display:block;min-width:0;}",
      ".tch-md-block>div{display:block;font:inherit;color:inherit;line-height:inherit;}",
      ".tch-md-block>div>:first-child{margin-top:0!important;}",
      ".tch-md-block>div>:last-child{margin-bottom:0!important;}",
      ".tch-md .katex{font-size:1.04em;}",
      ".tch-md .katex-display{display:block;margin:6px 0;overflow-x:auto;overflow-y:hidden;}",
      ".tch-input{box-sizing:border-box;width:100%;padding:7px 10px;border:1px solid var(--tch-border);border-radius:9px;background:transparent;color:var(--tch-text);font-family:inherit;font-size:14px;line-height:1.45;outline:none;transition:border-color .16s,box-shadow .16s;resize:vertical;}",
      ".tch-input:focus{border-color:var(--tch-text3);box-shadow:0 0 0 3px var(--tch-fill);}",
      ".tch-answer{margin-top:8px;padding:8px 0 2px;border-radius:0;background:transparent;border-left:0;font-size:14px;line-height:1.55;animation:tch-slide .3s cubic-bezier(.2,.8,.2,1) both;}",
      ".tch-answer.ok,.tch-answer.bad{border-left-color:transparent;}",
      ".tch-q{padding:12px 0;border-top:1px solid var(--tch-border2);}",
      ".tch-q:first-of-type{border-top:0;padding-top:2px;}",
      ".tch-compose{position:relative;max-width:100%;margin-top:8px;padding:6px 8px 6px 10px;border:1px solid var(--tch-border);border-radius:12px;background:var(--tch-bg);transition:width .18s ease,border-color .16s ease,background .16s ease,box-shadow .16s ease;}",
      ".tch-compose:focus-within{border-color:var(--tch-text3);box-shadow:0 0 0 3px var(--tch-fill);}",
      ".tch-compose.over{border-color:var(--tch-text2);background:var(--tch-fill);}",
      ".tch-compose.done{width:100%!important;background:var(--tch-bg2);}",
      ".tch-compose-row{display:flex;align-items:flex-end;gap:6px;}",
      ".tch-compose-input{flex:1;min-width:0;box-sizing:border-box;width:100%;min-height:30px;padding:3px 2px;border:0;outline:none;resize:none;overflow-y:auto;background:transparent;color:var(--tch-text);font-family:inherit;font-size:14px;line-height:1.5;}",
      ".tch-compose-input::placeholder{color:var(--tch-text3);}",
      ".tch-compose-add{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border:1px solid transparent;border-radius:8px;color:var(--tch-text3);font-size:18px;line-height:1;cursor:pointer;transition:background .15s,color .15s,border-color .15s;}",
      ".tch-compose-add:hover{background:var(--tch-fill);color:var(--tch-text);border-color:var(--tch-border);}",
      ".tch-compose .tch-thumbs{margin-top:6px;gap:6px;}",
      ".tch-compose .tch-thumb{width:56px;height:56px;border-radius:8px;}",
      ".tch-compose .tch-thumb-x{top:3px;right:3px;width:20px;height:20px;font-size:14px;}",
      ".tch-drop-err{margin-top:4px;font-size:12px;color:#e5484d;}",
      ".tch-thumbs{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;}",
      ".tch-thumb{position:relative;margin:0;width:84px;height:84px;border-radius:9px;overflow:hidden;border:1px solid var(--tch-border);background:var(--tch-bg2);animation:tch-pop .2s ease both;}",
      ".tch-thumb img{width:100%;height:100%;object-fit:cover;display:block;}",
      ".tch-thumb-x{position:absolute;top:4px;right:4px;width:22px;height:22px;border:0;border-radius:999px;background:rgba(0,0,0,.68);color:#fff;font-family:inherit;font-size:16px;font-weight:500;line-height:1;text-align:center;cursor:pointer;padding:0;margin:0;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;}",
      ".tch-qtitle{font-size:15.5px;font-weight:750;line-height:1.4;margin:0 0 6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;letter-spacing:-.005em;}",
      ".tch-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}",
      ".tch-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;}",
      ".tch-scroll{overflow-x:auto;width:100%;}",
      ".tch-fade{animation:tch-slide .3s cubic-bezier(.2,.8,.2,1) both;}",
      ".tch-muted{color:var(--tch-text2);font-size:13.5px;line-height:1.65;}",
      ".tch-svg svg{width:100%;height:auto;max-width:100%;display:block;}",
      ".tch-tree{list-style:none;margin:0;padding-left:16px;border-left:1px solid var(--tch-border);display:flex;flex-direction:column;gap:10px;}",
      ".tch-tree.root{padding-left:0;border-left:0;gap:12px;}",
      ".tch-node{display:inline-flex;align-items:center;gap:9px;padding:2px 0;border-radius:0;background:transparent;border:0;color:var(--tch-text);font-size:15px;font-weight:700;line-height:1.5;transition:color .16s ease,transform .18s cubic-bezier(.34,1.56,.64,1);}",
      ".tch-node::before{content:\"\";width:7px;height:7px;border-radius:50%;background:var(--node,#4d6bfe);flex:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--node,#4d6bfe) 16%,transparent);}",
      ".tch-node.root{font-size:19px;font-weight:800;letter-spacing:-.01em;}",
      ".tch-node:hover{transform:translateX(3px);color:color-mix(in srgb,var(--node,#4d6bfe) 58%,var(--tch-text));}",
      ".tch-kcard{position:relative;border-radius:16px;padding:18px 20px;border:1px solid color-mix(in srgb,var(--tone,#4d6bfe) 24%,var(--tch-border));background:color-mix(in srgb,var(--tone,#4d6bfe) 7%,var(--tch-bg));box-shadow:none;animation:tch-pop .38s cubic-bezier(.34,1.4,.64,1) backwards;transition:transform .22s cubic-bezier(.34,1.56,.64,1),box-shadow .22s ease,border-color .2s ease;}",
      ".tch-kcard:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--tone,#4d6bfe) 40%,var(--tch-border));box-shadow:0 10px 24px -16px color-mix(in srgb,var(--tone,#4d6bfe) 55%,transparent);}",
      ".tch-table{width:100%;border-collapse:collapse;font-size:14.5px;border:1px solid var(--tch-border);border-radius:14px;overflow:hidden;}",
      ".tch-table th{text-align:left;padding:12px 16px;background:var(--tch-bg2);font-weight:700;color:var(--tch-text);border-bottom:1px solid var(--tch-border);}",
      ".tch-table td{padding:12px 16px;border-bottom:1px solid var(--tch-border2);vertical-align:top;line-height:1.6;}",
      ".tch-table tr:last-child td{border-bottom:0;}",
      ".tch-link{color:var(--tch-accent);text-decoration:none;border-bottom:1px dashed color-mix(in srgb,var(--tch-accent) 55%,transparent);word-break:break-all;}",
      "[data-tch-quiz-card][data-collapsed=\"1\"]{cursor:pointer;transition:border-color .18s ease,background .18s ease;}",
      "[data-tch-quiz-card][data-collapsed=\"1\"]:hover{border-color:var(--tch-accent);background:color-mix(in srgb,var(--tch-accent) 4%,var(--tch-bg));}",
      "[data-tch-quiz-card][data-collapsed=\"1\"]:focus-visible{outline:2px solid var(--tch-accent);outline-offset:2px;}",
      ".tch-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;background:var(--tch-bg2);border:1px solid var(--tch-border2);padding:3px 7px;border-radius:8px;}",
      ".tch-timer{position:fixed;right:18px;top:86px;z-index:60;pointer-events:auto;font-family:inherit;color:var(--tch-text);}",
      ".tch-timer-card{width:318px;padding:16px 18px 18px;border-radius:22px;border:1px solid var(--tch-border);background:color-mix(in srgb,var(--tch-bg) 93%,transparent);box-shadow:0 18px 44px rgba(0,0,0,.14),0 2px 8px rgba(0,0,0,.05);animation:tch-bounce .36s cubic-bezier(.34,1.56,.64,1) both;backdrop-filter:blur(18px);overflow:hidden;}",
      ".tch-timer-fab{display:inline-flex;align-items:center;gap:8px;padding:8px 15px;border-radius:999px;border:1px solid var(--tch-border);background:color-mix(in srgb,var(--tch-bg) 94%,transparent);color:var(--tch-text);font-family:inherit;font-size:13px;font-weight:650;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.1);transition:transform .22s cubic-bezier(.34,1.56,.64,1),box-shadow .18s ease,background .18s ease;animation:tch-fab-in .34s cubic-bezier(.34,1.56,.64,1) both;}",
      ".tch-timer-fab:hover{transform:translateY(-2px) scale(1.04);box-shadow:0 8px 20px rgba(0,0,0,.16);background:var(--tch-bg);}",
      ".tch-timer-fab:active{transform:scale(.96);}",
      ".tch-timer-time{font-size:42px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;font-feature-settings:\"tnum\";text-align:center;line-height:1.18;margin:4px 0 12px;max-height:76px;overflow:hidden;opacity:1;transform:translateY(0) scale(1);transition:max-height .34s cubic-bezier(.4,0,.2,1),margin .34s cubic-bezier(.4,0,.2,1),opacity .24s ease,transform .34s cubic-bezier(.4,0,.2,1);}",
      ".tch-timer-time.tch-time-hidden{max-height:0;margin:0;opacity:0;transform:translateY(-10px) scale(.94);pointer-events:none;}",
      ".tch-timer-cs{font-size:21px;font-weight:650;color:var(--tch-text3);letter-spacing:-.02em;margin-left:2px;vertical-align:2px;}",
      ".tch-timer-card.tch-auto-start .tch-timer-time{animation:tch-clock-pop .92s cubic-bezier(.22,.9,.3,1) both;}",
      ".tch-wheel-wrap.rolling .tch-wheel{animation:tch-wheel-roll .72s cubic-bezier(.45,0,.3,1) infinite;transform-origin:center center;}",
      ".tch-focus-clock.tch-pending-roll{animation:tch-focus-pending 1.05s cubic-bezier(.45,0,.3,1) infinite;}",
      ".tch-focus-clock.tch-focus-start{animation:tch-clock-pop .92s cubic-bezier(.22,.9,.3,1) both;}",
      ".tch-seg{display:flex;padding:3px;gap:2px;border-radius:12px;background:var(--tch-fill);}",
      ".tch-seg button{flex:1;padding:6px 10px;border:0;border-radius:9px;background:transparent;color:var(--tch-text2);font-family:inherit;font-size:13px;font-weight:650;cursor:pointer;transition:background .18s ease,color .18s ease,transform .18s cubic-bezier(.34,1.56,.64,1),box-shadow .18s ease;}",
      ".tch-seg button:hover:not(:disabled){color:var(--tch-text);transform:translateY(-1px) scale(1.02);}",
      ".tch-seg button:active:not(:disabled){transform:scale(.96);}",
      ".tch-seg button:disabled{opacity:.55;cursor:default;}",
      ".tch-seg button.on{background:var(--tch-bg);color:var(--tch-text);box-shadow:0 1px 4px rgba(0,0,0,.12),0 0 0 1px var(--tch-border2);}",
      ".tch-wheel-clip{max-height:0;opacity:0;overflow:hidden;transform:translateY(12px) scale(.97);transform-origin:top center;pointer-events:none;transition:max-height .42s cubic-bezier(.4,0,.2,1),opacity .3s ease,transform .42s cubic-bezier(.4,0,.2,1);}",
      ".tch-wheel-clip.open{max-height:220px;opacity:1;transform:none;pointer-events:auto;}",
      ".tch-wheel-wrap{position:relative;display:flex;justify-content:center;margin:4px 0 12px;padding:0 2px;user-select:none;}",
      ".tch-wheel-band{position:absolute;left:0;right:0;top:72px;height:36px;border-radius:10px;background:var(--tch-fill);pointer-events:none;}",
      ".tch-wheel-col{position:relative;flex:1;min-width:0;z-index:1;}",
      ".tch-wheel{height:180px;box-sizing:border-box;overflow:hidden;padding:0;position:relative;touch-action:none;overscroll-behavior:contain;cursor:grab;outline:none;user-select:none;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 24%,#000 76%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 24%,#000 76%,transparent 100%);}",
      ".tch-wheel::-webkit-scrollbar{display:none;}",
      ".tch-wheel:active{cursor:grabbing;}",
      ".tch-wheel[aria-disabled=\"true\"]{cursor:default;opacity:.55;pointer-events:none;}",
      ".tch-wheel-item{position:absolute;left:0;right:0;top:72px;height:36px;line-height:36px;text-align:center;white-space:nowrap;font-size:21px;font-weight:600;color:var(--tch-text2);opacity:.6;transform-origin:center center;will-change:transform,opacity;font-variant-numeric:tabular-nums;}",
      ".tch-wheel-item.on{color:var(--tch-text);opacity:1;font-weight:750;}",
      ".tch-dd{position:relative;width:100%;}",
      ".tch-dd-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--tch-border);background:var(--tch-bg);color:var(--tch-text);font-family:inherit;font-size:14px;line-height:1.3;text-align:left;cursor:pointer;outline:none;transition:border-color .16s ease,box-shadow .16s ease,transform .18s cubic-bezier(.34,1.56,.64,1),background .16s ease;}",
      ".tch-dd-btn:hover:not(:disabled){border-color:var(--tch-text3);transform:translateY(-1px);}",
      ".tch-dd-btn:focus-visible,.tch-dd-btn.open{border-color:var(--tch-text3);box-shadow:0 0 0 3px var(--tch-fill);}",
      ".tch-dd-btn:disabled{opacity:.55;cursor:default;}",
      ".tch-dd-btn svg{flex:none;color:var(--tch-text3);transition:transform .2s cubic-bezier(.34,1.4,.64,1);}",
      ".tch-dd-btn.open svg{transform:rotate(180deg);}",
      ".tch-dd-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".tch-dd-menu{position:absolute;left:0;right:0;z-index:40;box-sizing:border-box;max-height:220px;overflow-y:auto;padding:5px;border-radius:14px;border:1px solid var(--tch-border);background:var(--tch-bg);box-shadow:0 14px 34px rgba(0,0,0,.14),0 2px 6px rgba(0,0,0,.05);transform-origin:top center;animation:tch-dd-in .2s cubic-bezier(.34,1.4,.64,1) both;scrollbar-width:thin;}",
      ".tch-dd-menu.up{transform-origin:bottom center;}",
      ".tch-dd-opt{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 10px;border:0;border-radius:9px;background:transparent;color:var(--tch-text);font-family:inherit;font-size:13.5px;line-height:1.35;text-align:left;cursor:pointer;transition:background .12s ease,color .12s ease,transform .14s cubic-bezier(.34,1.56,.64,1);}",
      ".tch-dd-opt:hover,.tch-dd-opt.active{background:var(--tch-fill);}",
      ".tch-dd-opt:active{transform:scale(.98);}",
      ".tch-dd-opt.selected{font-weight:700;}",
      ".tch-dd-opt svg{flex:none;color:var(--tch-accent);}",
      "@keyframes tch-dd-in{0%{opacity:0;transform:translateY(-5px) scale(.96);}100%{opacity:1;transform:none;}}",
      ".tch-check{display:inline-flex;align-items:center;gap:9px;font-size:13.5px;color:var(--tch-text2);cursor:pointer;user-select:none;}",
      ".tch-check input{accent-color:var(--tch-text);cursor:pointer;}",
      ".tch-mono{font-variant-numeric:tabular-nums;}",
      "@keyframes tch-pop{0%{opacity:0;transform:translateY(12px) scale(.94);}70%{opacity:1;transform:translateY(-2px) scale(1.015);}100%{opacity:1;transform:none;}}",
      "@keyframes tch-bounce{0%{opacity:0;transform:translateY(18px) scale(.86);}60%{opacity:1;transform:translateY(-4px) scale(1.03);}100%{opacity:1;transform:none;}}",
      "@keyframes tch-slide{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}",
      "@keyframes tch-fab-in{0%{opacity:0;transform:translateY(-8px) scale(.8);}70%{opacity:1;transform:translateY(2px) scale(1.06);}100%{opacity:1;transform:none;}}",
      ".tch-timer{user-select:none;}",
      ".tch-overtime-badge{align-items:center;gap:7px;padding:6px 11px;border-radius:999px;border:1px solid color-mix(in srgb,#d97706 34%,var(--tch-border));background:color-mix(in srgb,#f59e0b 12%,var(--tch-bg));color:#b45309;font-family:inherit;font-size:12px;font-weight:700;line-height:1.2;white-space:nowrap;font-variant-numeric:tabular-nums;box-shadow:0 8px 22px -16px rgba(0,0,0,.32);backdrop-filter:blur(12px);}",
      ".tch-overtime-digits{font-size:15px;font-weight:800;letter-spacing:-.01em;}",
      ".tch-overtime-corner{position:absolute;top:calc(100% + 8px);right:0;z-index:2;pointer-events:none;animation:tch-fab-in .34s cubic-bezier(.34,1.56,.64,1) both;}",
      ".tch-overtime-focus{position:absolute;left:16px;top:calc(var(--dsh-windows-titlebar-height,0px) + 54px);z-index:7;}",
      "body[data-ds-dark-theme] .tch-overtime-badge{color:#fbbf24;}",
      ".tch-timer-fab{touch-action:none;cursor:grab;}",
      ".tch-timer-fab:active{cursor:grabbing;}",
      ".tch-timer-head{cursor:grab;touch-action:none;user-select:none;}",
      ".tch-timer-head:active{cursor:grabbing;}",
      ".tch-timer-grip{display:inline-flex;align-items:center;gap:8px;min-width:0;}",
      ".tch-timer-grip svg{color:var(--tch-text3);flex:none;}",
      ".tch-timer.dragging{transition:none;}",
      ".tch-timer.dragging *{transition:none !important;}",
      ".tch-timer-focus{position:fixed;inset:0;z-index:2147483000;overflow:hidden;pointer-events:none;background:transparent;}",
      ".tch-focus-pane{--tch-scene-size:min(92vmin,720px);position:absolute;top:0;bottom:0;left:0;width:100vw;display:flex;flex-direction:column;align-items:center;justify-content:center;background:color-mix(in srgb,var(--tch-bg,#fff) 94%,transparent);overflow:hidden;pointer-events:auto;contain:layout paint style;will-change:left,width;transition:left .82s cubic-bezier(.4,0,.2,1),width .82s cubic-bezier(.4,0,.2,1),background .82s ease,box-shadow .82s ease;}",

      ".tch-focus-scene{position:absolute;width:var(--tch-scene-size);height:var(--tch-scene-size);left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;opacity:.74;transition:width .82s cubic-bezier(.4,0,.2,1),height .82s cubic-bezier(.4,0,.2,1),opacity .82s ease,filter .82s ease;}",
      ".tch-focus-scene svg{width:100%;height:100%;overflow:visible;display:block;}",
      ".tch-tree-ground{fill:color-mix(in srgb,var(--tch-text) 6%,transparent);}",
      ".tch-tree-shadow{fill:color-mix(in srgb,var(--tch-text) 9%,transparent);}",
      ".tch-tree-grow{transform-box:view-box;transform-origin:0 0;animation:tch-stage-grow 1.12s cubic-bezier(.24,.78,.3,1) both;}",
      ".tch-tree-sway{transform-box:view-box;transform-origin:0 0;animation:tch-tree-sway 4.6s ease-in-out infinite;}",
      ".tch-tree-sway.paused{animation-play-state:paused;}",
      ".tch-tree-grow.frozen{animation:none !important;}",
      ".tch-leaf-pop.frozen{animation:none !important;transform:none !important;opacity:1 !important;}",
      ".tch-leaf-pop{transform-box:fill-box;transform-origin:50% 100%;animation:tch-leaf-sprout .62s cubic-bezier(.3,1.32,.5,1) var(--ld,0ms) both;}",
      ".tch-tree-stem{fill:none;stroke:#5c9b6a;stroke-linecap:round;stroke-linejoin:round;} ",
      "body[data-ds-dark-theme] .tch-tree-stem{stroke:#79b98b;}",
      ".tch-tree-woodfill{fill:#7b5a40;stroke:none;}",
      "body[data-ds-dark-theme] .tch-tree-woodfill{fill:#b7997d;}",
      ".tch-tree-vein{fill:none;stroke:color-mix(in srgb,#fff 36%,transparent);stroke-width:1;stroke-linecap:round;}",
      ".tch-apple-fall{transform-box:fill-box;transform-origin:center;animation:tch-apple-drop 2.7s cubic-bezier(.4,0,.4,1) var(--delay,0ms) both;}",
      ".tch-apple-body{fill:#dc4b3e;}",
      ".tch-apple-shine{fill:none;stroke:rgba(255,255,255,.55);stroke-width:2.2;stroke-linecap:round;}",
      ".tch-apple-stem{fill:none;stroke:#6b4a33;stroke-width:2.3;stroke-linecap:round;}",
      ".tch-apple-leaf{fill:#5aa36f;}",
      ".tch-focus-dockbar{position:absolute;top:calc(var(--dsh-windows-titlebar-height,0px) + 12px);right:16px;z-index:5;display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;border:1px solid var(--tch-border);background:color-mix(in srgb,var(--tch-bg) 82%,transparent);backdrop-filter:blur(10px);}",
      ".tch-focus-dockbar button{border:0;background:transparent;color:var(--tch-text2);padding:5px 10px;border-radius:999px;font-family:inherit;font-size:12px;font-weight:650;line-height:1.3;cursor:pointer;transition:background .18s ease,color .18s ease,transform .18s cubic-bezier(.34,1.56,.64,1);}",
      ".tch-focus-dockbar button:hover{color:var(--tch-text);transform:translateY(-1px);}",
      ".tch-focus-dockbar button.on{background:var(--tch-text);color:var(--tch-bg);}",
      ".tch-timer-focus.tch-focus-dock-left .tch-focus-pane,.tch-timer-focus.tch-focus-dock-right .tch-focus-pane{--tch-scene-size:min(calc(clamp(320px,38vw,480px) - 48px),calc(100vh - 250px),420px);width:clamp(320px,38vw,480px);box-sizing:border-box;border-right:1px solid var(--tch-border);box-shadow:18px 0 50px -34px rgba(0,0,0,.28);background:color-mix(in srgb,var(--tch-bg,#fff) 97%,transparent);}",
      ".tch-timer-focus.tch-focus-dock-right .tch-focus-pane{left:calc(100vw - clamp(320px,38vw,480px));border-right:0;border-left:1px solid var(--tch-border);box-shadow:-18px 0 50px -34px rgba(0,0,0,.28);}",
      "[data-tch-shell=\"1\"]{width:calc(100vw - 0px) !important;margin-left:0 !important;margin-right:0 !important;transition:width .82s cubic-bezier(.4,0,.2,1),margin-left .82s cubic-bezier(.4,0,.2,1),margin-right .82s cubic-bezier(.4,0,.2,1) !important;}",
      "[data-tch-shell=\"1\"][data-tch-dock=\"right\"]{width:calc(100vw - clamp(320px,38vw,480px)) !important;margin-right:clamp(320px,38vw,480px) !important;}",
      "[data-tch-shell=\"1\"][data-tch-dock=\"left\"]{width:calc(100vw - clamp(320px,38vw,480px)) !important;margin-left:clamp(320px,38vw,480px) !important;}",
      ".tch-focus-dock-left .tch-focus-scene,.tch-focus-dock-right .tch-focus-scene{opacity:.30;filter:saturate(.82);}",
      ".tch-focus-dock-left .tch-focus-main,.tch-focus-dock-right .tch-focus-main{width:100%;box-sizing:border-box;padding:16px 14px 20px;}",
      ".tch-focus-dock-left .tch-focus-clock,.tch-focus-dock-right .tch-focus-clock{font-size:clamp(32px,4.9vw,64px);letter-spacing:-.045em;}",
      ".tch-focus-dock-left .tch-focus-controls,.tch-focus-dock-right .tch-focus-controls{margin-top:24px;gap:14px;}",
      ".tch-focus-dock-left .tch-focus-exit,.tch-focus-dock-right .tch-focus-exit{left:16px;top:calc(var(--dsh-windows-titlebar-height,0px) + 12px);transform:none;}",
      ".tch-focus-dock-left .tch-focus-exit:hover,.tch-focus-dock-right .tch-focus-exit:hover{transform:translateY(-2px);}",
      ".tch-focus-dock-left .tch-focus-exit:active,.tch-focus-dock-right .tch-focus-exit:active{transform:scale(.96);}",
      ".tch-focus-end{position:absolute;left:50%;bottom:clamp(24px,7vh,72px);z-index:6;display:inline-flex;align-items:center;gap:10px;padding:10px 18px 10px 12px;border-radius:999px;border:1px solid color-mix(in srgb,#3f8f66 30%,var(--tch-border));background:color-mix(in srgb,var(--tch-bg) 94%,transparent);box-shadow:0 14px 34px -18px rgba(0,0,0,.35);color:var(--tch-text);font-family:inherit;font-size:14.5px;font-weight:700;letter-spacing:.01em;white-space:nowrap;pointer-events:none;backdrop-filter:blur(12px);animation:tch-end-in .82s cubic-bezier(.34,1.42,.64,1) 3.4s both;}",
      ".tch-end-check{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:color-mix(in srgb,#3f8f66 16%,var(--tch-bg));color:#2f7a55;flex:none;}",
      "body[data-ds-dark-theme] .tch-end-check{color:#8fd3a8;}",
      "@keyframes tch-stage-grow{0%{transform:translateY(16px) scaleY(.86) rotate(-1.4deg);opacity:.62;}55%{transform:translateY(-4px) scaleY(1.03) rotate(1.2deg);opacity:1;}100%{transform:translateY(0) scaleY(1) rotate(0deg);opacity:1;}}",
      "@keyframes tch-leaf-sprout{0%{transform:scale(.05) rotate(-18deg);opacity:0;}60%{transform:scale(1.06) rotate(2deg);opacity:1;}100%{transform:scale(1) rotate(0deg);opacity:1;}}",
      "@keyframes tch-apple-drop{0%{opacity:0;transform:translate(0,0) scale(.3) rotate(0deg);}7%{opacity:1;transform:translate(0,0) scale(1.1) rotate(0deg);}12%{opacity:1;transform:translate(0,0) scale(1) rotate(0deg);}25%{opacity:1;transform:translate(0,2px) scale(1) rotate(2deg);}50%{opacity:1;transform:translate(var(--roll-55),var(--fall)) rotate(var(--rot-45));}62%{opacity:1;transform:translate(var(--roll-78),var(--fall-up)) rotate(var(--rot-70));}74%{opacity:1;transform:translate(var(--roll-90),var(--fall)) rotate(var(--rot-85));}86%{opacity:1;transform:translate(var(--roll),var(--fall-up2)) rotate(var(--rot-95));}100%{opacity:1;transform:translate(var(--roll),var(--fall)) rotate(var(--rot));}}",
      "@keyframes tch-end-in{0%{opacity:0;transform:translateX(-50%) translateY(16px) scale(.82);}65%{opacity:1;transform:translateX(-50%) translateY(-2px) scale(1.03);}100%{opacity:1;transform:translateX(-50%) translateY(0) scale(1);}}",
      ".tch-tree-wood{fill:none;stroke:#7b5a40;stroke-linecap:round;stroke-linejoin:round;}",
      "body[data-ds-dark-theme] .tch-tree-wood{stroke:#b7997d;}",
      ".tch-tree-leaf{stroke:color-mix(in srgb,#fff 24%,transparent);stroke-width:.7;}",
      ".tch-tree-leaf-0{fill:#4f9c72;}",
      ".tch-tree-leaf-1{fill:#72bb8d;}",
      ".tch-tree-leaf-2{fill:#3b8762;}",
      ".tch-tree-leaf-3{fill:#93d0a8;}",
      "body[data-ds-dark-theme] .tch-tree-leaf-0{fill:#3e8661;}",
      "body[data-ds-dark-theme] .tch-tree-leaf-1{fill:#5aa97b;}",
      "body[data-ds-dark-theme] .tch-tree-leaf-2{fill:#2e7050;}",
      "body[data-ds-dark-theme] .tch-tree-leaf-3{fill:#7abf96;}",
      ".tch-tree-leaf-light{fill:color-mix(in srgb,#fff 28%,transparent);stroke:0;}",
      ".tch-tree-seed{fill:#8a6748;}",
      ".tch-tree-bloom{transform-box:fill-box;transform-origin:center;animation:tch-bloom-pop .72s cubic-bezier(.34,1.56,.64,1) both;animation-delay:calc(var(--i) * 48ms);}",
      ".tch-tree-bloom-0{fill:#f2a65a;}",
      ".tch-tree-bloom-1{fill:#f4c95d;}",
      ".tch-tree-bloom-2{fill:#f39aa8;}",
      ".tch-tree-bloom-core{fill:#fff6dc;opacity:.85;}",
      ".tch-focus-mote{fill:#78bf93;opacity:.36;animation:tch-mote 8s ease-in-out infinite;animation-delay:calc(var(--i) * -1.6s);}",
      ".tch-focus-mote.paused{animation-play-state:paused;}",
      ".tch-focus-main{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:0;padding:24px;text-align:center;transition:width .82s cubic-bezier(.4,0,.2,1),padding .82s cubic-bezier(.4,0,.2,1);}",
      ".tch-focus-eyebrow{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;}",
      ".tch-focus-clock{position:relative;z-index:2;border:0;background:transparent;color:var(--tch-text);font-family:inherit;font-size:clamp(68px,14vw,168px);font-weight:800;letter-spacing:-.055em;line-height:1.05;font-variant-numeric:tabular-nums;font-feature-settings:\"tnum\";cursor:pointer;padding:0 12px;border-radius:28px;text-shadow:0 2px 26px color-mix(in srgb,var(--tch-bg) 92%,transparent),0 1px 3px color-mix(in srgb,var(--tch-bg) 80%,transparent);transition:transform .25s cubic-bezier(.34,1.56,.64,1),opacity .2s ease,font-size .82s cubic-bezier(.4,0,.2,1),letter-spacing .82s cubic-bezier(.4,0,.2,1);outline:none;}",
      ".tch-focus-clock:hover{transform:scale(1.012);}",
      ".tch-focus-clock:active{transform:scale(.985);}",
      ".tch-focus-clock.tch-ripple{animation:tch-focus-digits .7s cubic-bezier(.2,.8,.2,1) both;}",
      "@keyframes tch-clock-pop{0%{transform:scale(.94);opacity:.35;}55%{transform:scale(1.045);opacity:1;}100%{transform:scale(1);opacity:1;}}",
      "@keyframes tch-wheel-roll{0%{transform:perspective(520px) rotateX(0deg);}45%{transform:perspective(520px) rotateX(24deg);}100%{transform:perspective(520px) rotateX(0deg);}}",
      "@keyframes tch-focus-pending{0%{transform:perspective(600px) rotateX(0deg);}45%{transform:perspective(600px) rotateX(-14deg);}100%{transform:perspective(600px) rotateX(0deg);}}",
      ".tch-focus-cs{font-size:.44em;font-weight:650;color:var(--tch-text3);letter-spacing:-.02em;margin-left:.08em;vertical-align:.22em;}",
      ".tch-focus-mode{font-size:13px;font-weight:650;letter-spacing:.14em;color:var(--tch-text2);margin-top:6px;text-shadow:0 1px 12px var(--tch-bg);}",
      ".tch-focus-controls{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:18px;margin-top:34px;transition:margin-top .82s cubic-bezier(.4,0,.2,1),gap .82s cubic-bezier(.4,0,.2,1);}",
      ".tch-focus-play{display:inline-flex;align-items:center;justify-content:center;width:68px;height:68px;border-radius:50%;border:0;background:var(--tch-text);color:var(--tch-bg);cursor:pointer;transition:transform .25s cubic-bezier(.34,1.56,.64,1),opacity .16s ease;box-shadow:0 12px 30px -12px color-mix(in srgb,var(--tch-text) 65%,transparent);}",
      ".tch-focus-play:hover:not(:disabled){transform:translateY(-2px) scale(1.06);}",
      ".tch-focus-play:active:not(:disabled){transform:scale(.94);}",
      ".tch-focus-play:disabled{opacity:.35;cursor:not-allowed;}",
      ".tch-focus-side{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:50%;border:1px solid var(--tch-border);background:color-mix(in srgb,var(--tch-bg) 78%,transparent);color:var(--tch-text2);cursor:pointer;backdrop-filter:blur(8px);transition:transform .25s cubic-bezier(.34,1.56,.64,1),background .16s ease,color .16s ease,border-color .16s ease;}",
      ".tch-focus-side:hover{transform:translateY(-2px) scale(1.06);color:var(--tch-text);background:var(--tch-bg);border-color:var(--tch-text3);}",
      ".tch-focus-side:active{transform:scale(.94);}",
      ".tch-focus-exit{position:absolute;left:50%;top:20px;right:auto;z-index:3;display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;border:1px solid var(--tch-border);background:color-mix(in srgb,var(--tch-bg) 74%,transparent);color:var(--tch-text2);font-family:inherit;font-size:13.5px;font-weight:650;cursor:pointer;backdrop-filter:blur(10px);transform:translateX(-50%);transition:transform .22s cubic-bezier(.34,1.56,.64,1),color .16s ease,background .16s ease,left .82s cubic-bezier(.4,0,.2,1),top .82s cubic-bezier(.4,0,.2,1);}",
      ".tch-focus-exit:hover{transform:translateX(-50%) translateY(-2px);color:var(--tch-text);background:var(--tch-bg);}",
      ".tch-focus-exit:active{transform:translateX(-50%) scale(.96);}",
      ".tch-timer-focus-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:44px;padding:0 14px;border-radius:999px;border:1px solid color-mix(in srgb,#3f8f66 35%,var(--tch-border));background:color-mix(in srgb,#3f8f66 9%,var(--tch-bg));color:color-mix(in srgb,#2f7a55 70%,var(--tch-text));font-family:inherit;font-size:14px;font-weight:650;cursor:pointer;transition:transform .22s cubic-bezier(.34,1.56,.64,1),background .18s ease,border-color .18s ease,opacity .18s ease;}",
      ".tch-timer-focus-btn:hover:not(:disabled){transform:translateY(-2px) scale(1.04);background:color-mix(in srgb,#3f8f66 17%,var(--tch-bg));border-color:color-mix(in srgb,#3f8f66 55%,var(--tch-border));}",
      ".tch-timer-focus-btn:active:not(:disabled){transform:scale(.96);}",
      ".tch-timer-focus-btn:disabled{opacity:.38;cursor:not-allowed;filter:saturate(.4);}",
      "body[data-ds-dark-theme] .tch-timer-focus-btn{color:color-mix(in srgb,#9bd6ae 75%,var(--tch-text));}",
      "@keyframes tch-tree-sway{0%,100%{transform:rotate(-1.15deg);}32%{transform:rotate(.85deg);}68%{transform:rotate(-.35deg);}}",
      "@keyframes tch-bloom-pop{0%{opacity:0;transform:scale(0);}70%{opacity:1;transform:scale(1.22);}100%{opacity:1;transform:scale(1);}}",
      "@keyframes tch-mote{0%,100%{transform:translate3d(0,0,0);opacity:.14;}50%{transform:translate3d(14px,-24px,0);opacity:.56;}}",
      "@keyframes tch-focus-digits{0%{transform:translateY(0) scale(1);}35%{transform:translateY(-6px) scale(1.025);}100%{transform:translateY(0) scale(1);}}",
      "@media(max-width:640px){.tch-timer-card{width:min(318px,calc(100vw - 24px));}.tch-focus-clock{font-size:clamp(52px,18vw,110px);}.tch-focus-exit{top:12px;}.tch-focus-play{width:60px;height:60px;}.tch-focus-controls{gap:14px;margin-top:24px;}}",
      "@media(prefers-reduced-motion:reduce){.tch-focus-pane,.tch-focus-scene,.tch-focus-main,.tch-focus-clock,.tch-focus-controls,.tch-focus-exit,.tch-focus-dockbar,.tch-timer-focus,.tch-tree-sway,.tch-tree-grow,.tch-leaf-pop,.tch-apple-fall,.tch-focus-end,.tch-tree-bloom,.tch-focus-mote,.tch-focus-clock{animation:none !important;}.tch-leaf-pop{opacity:1 !important;transform:none !important;}.tch-apple-fall{opacity:1 !important;transform:translate(var(--roll,0px),var(--fall,0px)) !important;}.tch-focus-end{opacity:1 !important;transform:translateX(-50%) !important;}.tch-timer-time,.tch-wheel-clip{transition:none !important;}}",
      "@media(prefers-reduced-motion:reduce){.tch-card,.tch-kcard,.tch-timer-card,.tch-timer-fab,.tch-answer,.tch-fade{animation:none !important;}.tch-pill,.tch-btn,.tch-opt,.tch-dot,.tch-node,.tch-kcard,.tch-seg button,.tch-timer-fab{transition:none !important;}}",
    ].join('\n');

    const TONES = { blue: '#3b82f6', green: '#10b981', orange: '#f59e0b', red: '#ef4444', purple: '#8b5cf6', yellow: '#d9a406', teal: '#14b8a6', pink: '#ec4899', gray: '#8b95a5' };
    function tone(t) { return TONES[t] || TONES.blue; }
    function pillStyle(t) { return { '--pill': tone(t) }; }
    function cardTone(t) { return { '--tone': tone(t) }; }

    function Pill(props) {
      const c = props.children;
      const inner = (typeof c === 'string' || typeof c === 'number') ? h(MathText, { text: String(c) }) : c;
      return h('span', { className: 'tch-pill', style: pillStyle(props.tone) }, inner);
    }

    // 模型生成的围栏 JSON 常有小毛病：缺最后几个括号、尾随逗号、字符串里裸换行/引号、
    // 或者前后夹了说明文字。先尽量修复成合法 JSON，再交给 JSON.parse；修不好才把原始错误报出来。
    function stripJsonWrapper(raw) {
      let s = String(raw == null ? '' : raw);
      s = s.replace(/^\uFEFF/, '').replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
      const fence = s.match(/^```[a-zA-Z0-9_-]*\s*\n([\s\S]*?)\n?```$/);
      if (fence) s = fence[1].trim();
      return s;
    }
    function repairJsonSource(raw) {
      let s = stripJsonWrapper(raw);
      if (!s) throw new Error('内容为空');
      const first = s.search(/[\{\[]/);
      if (first > 0) s = s.slice(first);
      const out = [];
      const stack = [];
      let inStr = false;
      let esc = false;
      let changed = false;
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (inStr) {
          if (esc) { out.push(c); esc = false; continue; }
          if (c === '\\') { out.push(c); esc = true; continue; }
          if (c === '"') {
            let j = i + 1;
            while (j < s.length && /\s/.test(s[j])) j++;
            const next = j >= s.length ? '' : s[j];
            if (next === '' || next === ':' || next === ',' || next === '}' || next === ']') { inStr = false; out.push(c); }
            else { out.push('\\"'); changed = true; }
            continue;
          }
          if (c === '\n') { out.push('\\n'); changed = true; continue; }
          if (c === '\r') { out.push('\\r'); changed = true; continue; }
          if (c === '\t') { out.push('\\t'); changed = true; continue; }
          if (c.charCodeAt(0) < 0x20) { out.push('\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); changed = true; continue; }
          out.push(c);
          continue;
        }
        if (c === '"') { inStr = true; out.push(c); continue; }
        if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; changed = true; continue; }
        if (c === '/' && s[i + 1] === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++; i++; changed = true; continue; }
        if (c === '}' || c === ']') {
          let k = out.length - 1;
          while (k >= 0 && /\s/.test(out[k])) k--;
          if (k >= 0 && out[k] === ',') { out.length = k; changed = true; }
          let popped = false;
          if (stack.length && ((stack[stack.length - 1] === '{' && c === '}') || (stack[stack.length - 1] === '[' && c === ']'))) { stack.pop(); popped = true; }
          out.push(c);
          if (popped && stack.length === 0) break;
          continue;
        }
        if (c === '{' || c === '[') stack.push(c);
        out.push(c);
      }
      if (inStr) {
        if (esc && out.length && out[out.length - 1] === '\\') out.pop();
        out.push('"');
        changed = true;
      }
      while (out.length && /\s/.test(out[out.length - 1])) out.pop();
      if (out.length && out[out.length - 1] === ',') { out.pop(); changed = true; }
      let last = out.length - 1;
      while (last >= 0 && /\s/.test(out[last])) last--;
      if (last >= 0 && out[last] === ':') { out.push('null'); changed = true; }
      while (stack.length) { const open = stack.pop(); out.push(open === '{' ? '}' : ']'); changed = true; }
      return out.join('');
    }
    function parseJSON(code) {
      const raw = String(code == null ? '' : code);
      try {
        const value = JSON.parse(stripJsonWrapper(raw));
        if (!value || typeof value !== 'object') return { error: '内容需要是 JSON 对象或数组' };
        return { value };
      } catch (firstErr) {
        try {
          const value = JSON.parse(repairJsonSource(raw));
          if (!value || typeof value !== 'object') return { error: '内容需要是 JSON 对象或数组' };
          return { value, repaired: true };
        } catch (err) {
          return { error: 'JSON 解析失败：' + String(err && err.message ? err.message : err) };
        }
      }
    }
    function SectionMessage(props) {
      return h('div', { className: 'tch-root tch-card' },
        h('div', { className: 'tch-muted', style: { color: props.tone === 'red' ? '#ef4444' : undefined } }, props.children));
    }
    function Pending(props) {
      return h('div', { className: 'tch-root tch-card' }, h('div', { className: 'tch-muted' }, '正在生成' + (props.what || '内容') + '…'));
    }
    function toList(v) {
      if (Array.isArray(v)) return v.map((x) => String(x)).filter(Boolean);
      if (v === undefined || v === null || v === '') return [];
      return String(v).split(/\n+/).map((s) => s.replace(/^[-*\d.、)]+\s*/, '').trim()).filter(Boolean);
    }
    function isUrl(v) { return /^https?:\/\//i.test(String(v || '')); }

    // ---------- rich text + LaTeX：交给 DSH 自带的 MarkdownText（同一套 KaTeX 与样式） ----------
    function splitMathSegments(input) {
      const text = String(input == null ? '' : input);
      const segs = []; let buf = ''; let i = 0;
      const flush = () => { if (buf) { segs.push({ type: 'text', value: buf }); buf = ''; } };
      while (i < text.length) {
        const two = text.slice(i, i + 2);
        if (two === '$$' || two === '\\[' || two === '\\(') {
          const display = two === '$$' || two === '\\[';
          const close = two === '$$' ? '$$' : (two === '\\[' ? '\\]' : '\\)');
          const end = text.indexOf(close, i + 2);
          if (end > i + 2) { flush(); segs.push({ type: 'math', value: text.slice(i + 2, end), display }); i = end + close.length; continue; }
        }
        if (text[i] === '$' && text[i + 1] !== '$') {
          let j = i + 1; let found = -1;
          while (j < text.length) { if (text[j] === '\\') { j += 2; continue; } if (text[j] === '$') { found = j; break; } j++; }
          if (found > i + 1) { flush(); segs.push({ type: 'math', value: text.slice(i + 1, found), display: false }); i = found + 1; continue; }
        }
        buf += text[i++];
      }
      flush();
      return segs;
    }
const AM_GREEK = { 'α':'\\alpha', 'β':'\\beta', 'γ':'\\gamma', 'δ':'\\delta', 'ε':'\\varepsilon', 'ζ':'\\zeta', 'η':'\\eta', 'θ':'\\theta', 'ι':'\\iota', 'κ':'\\kappa', 'λ':'\\lambda', 'μ':'\\mu', 'ν':'\\nu', 'ξ':'\\xi', 'π':'\\pi', 'ρ':'\\rho', 'σ':'\\sigma', 'ς':'\\varsigma', 'τ':'\\tau', 'υ':'\\upsilon', 'φ':'\\varphi', 'χ':'\\chi', 'ψ':'\\psi', 'ω':'\\omega', 'Γ':'\\Gamma', 'Δ':'\\Delta', 'Θ':'\\Theta', 'Λ':'\\Lambda', 'Ξ':'\\Xi', 'Π':'\\Pi', 'Σ':'\\Sigma', 'Υ':'\\Upsilon', 'Φ':'\\Phi', 'Ψ':'\\Psi', 'Ω':'\\Omega', 'ϕ':'\\phi', 'ϵ':'\\epsilon' };
const AM_SYMBOL = { '−':'-', '–':'-', '×':'\\times', '÷':'\\div', '·':'\\cdot', '⋅':'\\cdot', '±':'\\pm', '∓':'\\mp', '≤':'\\le', '≥':'\\ge', '≠':'\\ne', '≈':'\\approx', '≡':'\\equiv', '∼':'\\sim', '∝':'\\propto', '→':'\\to', '←':'\\leftarrow', '↔':'\\leftrightarrow', '⇒':'\\Rightarrow', '⇔':'\\Leftrightarrow', '∞':'\\infty', '∑':'\\sum', '∏':'\\prod', '∫':'\\int', '∂':'\\partial', '∇':'\\nabla', '√':'\\surd', '∈':'\\in', '∉':'\\notin', '⊂':'\\subset', '⊃':'\\supset', '⊆':'\\subseteq', '⊇':'\\supseteq', '∪':'\\cup', '∩':'\\cap', '∅':'\\emptyset', '∀':'\\forall', '∃':'\\exists', '∠':'\\angle', '⊥':'\\perp', '∥':'\\parallel', '⊕':'\\oplus', '⊗':'\\otimes', '∴':'\\therefore', '∵':'\\because', '°':'^{\\circ}', '′':"'", '″':"''", '…':'\\dots', '⋯':'\\cdots', 'ℝ':'\\mathbb{R}', 'ℂ':'\\mathbb{C}', 'ℕ':'\\mathbb{N}', 'ℤ':'\\mathbb{Z}', 'ℚ':'\\mathbb{Q}', 'ℓ':'\\ell', 'ℏ':'\\hbar', 'ℯ':'e', 'ℊ':'g', 'ℴ':'o' };
const AM_SUP = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-','⁼':'=','⁽':'(','⁾':')','ⁿ':'n','ⁱ':'i','ᵀ':'T','ᵏ':'k','ˣ':'x','ʸ':'y','ᵃ':'a','ᵇ':'b','ᶜ':'c','ᵈ':'d','ᵉ':'e','ᶠ':'f','ᵍ':'g','ʰ':'h','ʲ':'j','ˡ':'l','ᵐ':'m','ᵒ':'o','ᵖ':'p','ʳ':'r','ˢ':'s','ᵗ':'t','ᵘ':'u','ᵛ':'v','ʷ':'w','ᶻ':'z' };
const AM_SUB = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','₊':'+','₋':'-','₌':'=','₍':'(','₎':')','ₙ':'n','ᵢ':'i','ₖ':'k','ₓ':'x','ₐ':'a','ₑ':'e','ₒ':'o','ₕ':'h','ⱼ':'j','ₗ':'l','ₘ':'m','ₚ':'p','ᵣ':'r','ₛ':'s','ₜ':'t','ᵤ':'u','ᵥ':'v' };
const AM_FUNCS = new Set(['cos','sin','tan','sec','csc','cot','arcsin','arccos','arctan','sinh','cosh','tanh','log','ln','lg','exp','lim','max','min','sup','inf','sinc','rect','sgn','sign','fft','ifft','fft2','abs','arg','det','mod','gcd','lcm']);
const AM_STOP = new Set(['and','or','the','is','are','was','were','be','been','of','to','in','on','at','by','for','with','from','as','into','onto','than','then','that','this','these','those','it','its','we','you','they','he','she','i','can','could','may','might','will','would','shall','should','must','do','does','did','not','no','yes','but','if','else','when','where','while','which','who','what','how','why','so','such','via','use','used','using','see','let','get','set','has','have','had','also','only','just','all','any','each','both','more','most','some','many','much','very','here','there']);
function amUnicodeToTex(input) {
  const s = String(input == null ? '' : input); let out = ''; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\\') { out += ch; i++; if (i < s.length) { out += s[i]; i++; } continue; }
    if (AM_SUP[ch] !== undefined) { let t = ''; while (i < s.length && AM_SUP[s[i]] !== undefined) { t += AM_SUP[s[i]]; i++; } out += '^{' + t + '}'; continue; }
    if (AM_SUB[ch] !== undefined) { let t = ''; while (i < s.length && AM_SUB[s[i]] !== undefined) { t += AM_SUB[s[i]]; i++; } out += '_{' + t + '}'; continue; }
    if (AM_GREEK[ch] !== undefined) { out += AM_GREEK[ch]; if (/[A-Za-z0-9]/.test(s[i + 1] || '')) out += ' '; i++; continue; }
    if (AM_SYMBOL[ch] !== undefined) { const sym = AM_SYMBOL[ch]; out += sym; if (/\\[A-Za-z]+$/.test(sym) && /[A-Za-z0-9]/.test(s[i + 1] || '')) out += ' '; i++; continue; }
    if (ch === '%' || ch === '#') { out += '\\' + ch; i++; continue; }
    out += ch; i++;
  }
  return out;
}
// 模型偶尔把 TeX 命令多转义一层（`\\Omega` 而不是 `\Omega`），KaTeX 会把 `\\` 当换行。
// 只把数学环境外紧贴多字母命令名的连续反斜杠收成一个；环境内的 `\\` 是换行，原样保留。
function amNormalizeEscapes(input) {
  const s = String(input == null ? '' : input); let out = '', last = 0, depth = 0, m;
  const env = /\\(begin|end)\{[A-Za-z*]+\}/g;
  while ((m = env.exec(s))) {
    const chunk = s.slice(last, m.index);
    out += (depth ? chunk : chunk.replace(/\\{2,}(?=[A-Za-z]{2,})/g, '\\')) + m[0];
    depth = m[1] === 'begin' ? depth + 1 : Math.max(0, depth - 1);
    last = env.lastIndex;
  }
  const tail = s.slice(last);
  return out + (depth ? tail : tail.replace(/\\{2,}(?=[A-Za-z]{2,})/g, '\\'));
}
const AM_OPNAMES = { arcsin:'\\arcsin', arccos:'\\arccos', arctan:'\\arctan', sinh:'\\sinh', cosh:'\\cosh', tanh:'\\tanh', sinc:'\\operatorname{sinc}', rect:'\\operatorname{rect}', sign:'\\operatorname{sign}', sin:'\\sin', cos:'\\cos', tan:'\\tan', sec:'\\sec', csc:'\\csc', cot:'\\cot', log:'\\log', ln:'\\ln', lg:'\\lg', exp:'\\exp', lim:'\\lim', max:'\\max', min:'\\min', sgn:'\\operatorname{sgn}' };
function amMathTex(src) {
  let t = amNormalizeEscapes(amUnicodeToTex(src));
  t = t.replace(/>=/g, '\\ge ').replace(/<=/g, '\\le ').replace(/!=/g, '\\ne ').replace(/->/g, '\\to ').replace(/=>/g, '\\Rightarrow ');
  t = t.replace(/(?<![A-Za-z\\])(arcsin|arccos|arctan|sinh|cosh|tanh|sinc|rect|sign|sin|cos|tan|sec|csc|cot|log|ln|lg|exp|lim|max|min|sgn)(?=[0-9A-Za-z(])/g, (m) => AM_OPNAMES[m] + ' ');
  return t;
}
function amBalanced(s) {
  let p = 0, b = 0, c = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]; if (ch === '\\') { i++; continue; }
    if (ch === '(') p++; else if (ch === ')') p--;
    else if (ch === '[') b++; else if (ch === ']') b--;
    else if (ch === '{') c++; else if (ch === '}') c--;
    if (p < 0 || b < 0 || c < 0) return false;
  }
  return p === 0 && b === 0 && c === 0;
}
function amAccept(core) {
  if (!core || core.length > 600) return null;
  if (/https?:\/\/|www\.|`/.test(core)) return null;
  if (/^[A-Za-z]:[\\\/]/.test(core)) return null;
  if (!amBalanced(core)) return null;
  if (/[=+\-−*\/·×÷±∓^_<>\\,;:]$/.test(core)) return null;
  if (/^[*\/×÷^_]/.test(core)) return null;
  const visible = core.replace(/\\[A-Za-z]+/g, ' ');
  const words = visible.match(/[A-Za-z]{2,}/g) || [];
  let prose = 0;
  for (const w of words) { const lw = w.toLowerCase(); if (AM_STOP.has(lw)) return null; if (!AM_FUNCS.has(lw)) prose++; }
  if (prose >= 2) return null;
  const hasRel = /[=<>≤≥≠≈≡→←↔⇒⇔∈∉⊂⊃⊆⊇∝]/.test(core);
  const hasScript = /\^\{|_\{/.test(core);
  const hasBareScript = /[\^_][A-Za-z0-9]/.test(core);
  const hasCaret = /\^[A-Za-z0-9(]/.test(core);
  const hasUniScript = /[\u2070-\u209F]/.test(core);
  const hasGreek = /[\u0370-\u03FF]/.test(core);
  const hasCmd = /\\[A-Za-z]{2,}/.test(core);
  const hasOp = /[+\-−*\/·×÷±∓]/.test(core);
  const hasCall = /[A-Za-z][A-Za-z0-9']*\s*\(/.test(core);
  const hasFunc = /\b(?:cos|sin|tan|sec|csc|cot|arcsin|arccos|arctan|sinh|cosh|tanh|log|ln|lg|exp|lim|max|min|sup|inf|sinc|rect|sgn|sign|fft|ifft)\b/.test(core);
  const signal = hasCmd || hasScript || hasCaret || hasUniScript || (hasBareScript && (hasRel || hasGreek || hasOp)) || (hasGreek && (hasRel || hasOp || hasCall || core.length <= 24)) || (hasFunc && hasOp) || (hasRel && (hasOp || hasCall || hasFunc || hasGreek || core.length <= 48));
  if (!signal) return null;
  return amMathTex(core);
}
const AM_RUN = /[A-Za-z0-9 \t+\-−=^_()[\]{}<>|.,:;!?~'%\\\/·×÷±∓≤≥≠≈≡→←↔⇒⇔∞∑∏∫∂∇√∈∉⊂⊃⊆⊇∪∩∅∀∃∠⊥∥⊕⊗∴∵°′″…\u0370-\u03FF\u2070-\u209F]+/g;
const AM_PROTECT = /(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$((?:\\.|[^$\n\\])+?)(?<!\\)\$|`[^`\n]+`|!?\[[^\]\n]*\]\([^)\s]+\)|\[\[[A-Za-z_][A-Za-z0-9_-]{0,63}\]\]/g;
function amScanGap(gap) {
  let out = ''; let last = 0; let m; AM_RUN.lastIndex = 0;
  while ((m = AM_RUN.exec(gap))) {
    let a = m.index; let b = a + m[0].length;
    while (a < b && /[ \t]/.test(gap[a])) a++;
    while (b > a && /[ \t.,;:!?]/.test(gap[b - 1])) b--;
    while (a < b && /[,;:]/.test(gap[a])) a++;
    const tex = amAccept(gap.slice(a, b));
    if (tex) { out += gap.slice(last, a) + '$' + tex + '$'; last = b; }
  }
  return out + gap.slice(last);
}
function amAutoMathText(input) {
  const text = String(input == null ? '' : input);
  if (!text) return text;
  let out = ''; let last = 0; let m; AM_PROTECT.lastIndex = 0;
  while ((m = AM_PROTECT.exec(text))) {
    if (m.index > last) out += amScanGap(text.slice(last, m.index));
    let repl;
    if (m[1] !== undefined) repl = '$$' + amMathTex(m[1]) + '$$';
    else if (m[2] !== undefined) repl = '\\[' + amMathTex(m[2]) + '\\]';
    else if (m[3] !== undefined) repl = '\\(' + amMathTex(m[3]) + '\\)';
    else if (m[4] !== undefined) repl = '$' + amMathTex(m[4]) + '$';
    else repl = m[0];
    out += repl; last = m.index + m[0].length;
    if (m[0].length === 0) AM_PROTECT.lastIndex++;
  }
  if (last < text.length) out += amScanGap(text.slice(last));
  return out;
}
    function prepareMathMarkdown(input) {
      const text = String(input == null ? '' : input);
      const segs = splitMathSegments(text);
      return segs.map((s) => {
        if (s.type !== 'math') return amAutoMathText(s.value);
        const tex = amMathTex(s.value);
        return s.display ? '\n$$\n' + tex + '\n$$\n' : '$' + tex + '$';
      }).join('');
    }
    function MathText(props) {
      const raw = String(props.text == null ? '' : props.text);
      if (!raw) return null;
      const inline = props.inline === true || props.block !== true && props.inline !== false;
      return h('span', { className: 'tch-md' + (inline ? '' : ' tch-md-block') },
        h(MarkdownText, { text: prepareMathMarkdown(raw), labels: MD_LABELS, variant: inline ? 'compact' : 'body' })
      );
    }

    // ---------- quiz ----------
    const QUIZ_TYPES = { single: '单选', multiple: '多选', combo: '单选+自填', boolean: '判断', fill: '填空', text: '主观' };
    function normalizeOptions(q) {
      const type = q.type;
      if (type === 'boolean') {
        if (Array.isArray(q.options) && q.options.length >= 2) return q.options.map((o) => typeof o === 'string' ? o : String(o && (o.text || o.label) || ''));
        return ['正确', '错误'];
      }
      if (type === 'fill' || type === 'text') return [];
      const raw = q.options;
      if (Array.isArray(raw)) return raw.map((o) => typeof o === 'string' ? o : String(o && (o.text || o.label || o.value) || ''));
      if (raw && typeof raw === 'object') return Object.values(raw).map((o) => typeof o === 'string' ? o : String(o && (o.text || o.label) || ''));
      return [];
    }
    function normalizeQuestion(q, i) {
      const rawType = String(q.type || 'single').toLowerCase();
      const type = ['single', 'multiple', 'boolean', 'fill', 'text', 'combo'].includes(rawType) ? rawType : 'single';
      return {
        id: q.id || ('q' + (i + 1)), type, question: String(q.question || q.prompt || q.title || ('第 ' + (i + 1) + ' 题')),
        options: normalizeOptions({ ...q, type }),
        customLabel: String(q.customLabel || '其他（自行填写）'),
        answer: q.answer !== undefined ? q.answer : (q.answers !== undefined ? q.answers : q.correct),
        explanation: String(q.explanation || q.analysis || ''),
        steps: toList(q.steps), source: String(q.source || ''),
        points: Number.isFinite(Number(q.points)) ? Number(q.points) : 1,
      };
    }
    function resolveIndex(q, ans) {
      if (ans === undefined || ans === null || ans === '') return null;
      const len = q.options.length;
      if (typeof ans === 'boolean') return ans ? 0 : 1;
      if (typeof ans === 'number' && Number.isFinite(ans)) {
        if (Number.isInteger(ans) && ans >= 0 && ans < len) return ans;
        if (Number.isInteger(ans) && ans >= 1 && ans <= len) return ans - 1;
        return null;
      }
      const s = String(ans).trim();
      const upper = s.toUpperCase();
      if (/^[A-Z]$/.test(upper)) { const idx = upper.charCodeAt(0) - 65; return idx >= 0 && idx < len ? idx : null; }
      const m = /^([A-Z])[\.、:：)）]/.exec(upper);
      if (m) { const idx = m[1].charCodeAt(0) - 65; if (idx >= 0 && idx < len) return idx; }
      const low = s.toLowerCase();
      if (['正确', '对', 'true', 't', '√', 'yes', '是'].includes(low)) return 0;
      if (['错误', '错', 'false', 'f', '×', 'no', '否'].includes(low)) return 1;
      if (/^\d+$/.test(s)) { const n = Number(s); if (n >= 0 && n < len) return n; if (n >= 1 && n <= len) return n - 1; }
      const idx = q.options.findIndex((o) => String(o).trim() === s);
      return idx >= 0 ? idx : null;
    }
    function answerIndices(q) {
      if (q.type === 'multiple') {
        const arr = Array.isArray(q.answer) ? q.answer : (typeof q.answer === 'string' && /[,，、\s]+/.test(q.answer) ? q.answer.split(/[,，、\s]+/).filter(Boolean) : [q.answer]);
        return Array.from(new Set(arr.map((a) => resolveIndex(q, a)).filter((x) => x !== null))).sort((a, b) => a - b);
      }
      const idx = resolveIndex(q, q.answer);
      return idx === null ? [] : [idx];
    }
    function normalizeFill(v) {
      let s = String(v == null ? '' : v).trim();
      s = s.replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).replace(/\u3000/g, ' ');
      s = s.replace(/[−–—]/g, '-').replace(/[×✕]/g, '*').replace(/[÷]/g, '/').replace(/[，]/g, ',').replace(/[；]/g, ';').replace(/[：]/g, ':');
      return s.replace(/\s+/g, ' ').trim().toLowerCase();
    }
    function fillAnswers(q) {
      if (Array.isArray(q.answer)) return q.answer.flatMap((x) => Array.isArray(x) ? x : String(x).split(/[;；|｜\n]/)).map((x) => String(x)).filter((x) => x.trim() !== '');
      if (q.answer === undefined || q.answer === null) return [];
      return String(q.answer).split(/[;；|｜\n]/).map((x) => x.trim()).filter(Boolean);
    }
    function answerText(q) {
      if (q.type === 'single' || q.type === 'boolean' || q.type === 'multiple') {
        const idx = answerIndices(q);
        if (!idx.length) return '未提供';
        return idx.map((i) => String.fromCharCode(65 + i) + '. ' + (q.options[i] || '')).join('  ');
      }
      if (q.type === 'fill') return fillAnswers(q).join(' / ') || '未提供';
      return String(q.answer == null ? '' : q.answer);
    }
    function graded(q, value) {
      if (q.type === 'text') return { correct: null };
      if (q.type === 'combo') {
        if (!value || typeof value !== 'object' || typeof value.choice !== 'number') return { correct: null };
        if (value.choice === q.options.length) {
          const norm = normalizeFill(value.text);
          if (!norm) return { correct: null };
          const list = fillAnswers(q).map(normalizeFill).filter(Boolean);
          const custom = Array.isArray(q.customAnswers) ? q.customAnswers.map(normalizeFill).filter(Boolean) : [];
          const all = [...list, ...custom];
          if (!all.length) return { correct: null };
          return { correct: all.includes(norm) };
        }
        const expected = answerIndices(q);
        if (!expected.length) return { correct: null };
        return { correct: expected.includes(value.choice) };
      }
      if (q.type === 'fill') {
        const list = fillAnswers(q);
        if (!list.length) return { correct: null };
        const norm = normalizeFill(value);
        return { correct: Boolean(norm) && list.some((a) => normalizeFill(a) === norm) };
      }
      const expected = answerIndices(q);
      if (!expected.length) return { correct: null };
      if (q.type === 'multiple') {
        const got = Array.isArray(value) ? [...value].sort((a, b) => a - b) : [];
        return { correct: got.length === expected.length && got.every((v, i) => v === expected[i]) };
      }
      return { correct: typeof value === 'number' && value === expected[0] };
    }
    function selectedLabel(q, value) {
      if (q.type === 'combo') {
        if (!value || typeof value !== 'object' || typeof value.choice !== 'number') return '（未作答）';
        if (value.choice === q.options.length) { const t = String(value.text == null ? '' : value.text).trim(); return t ? '自填：' + t : '（未作答）'; }
        return typeof q.options[value.choice] === 'string' ? (String.fromCharCode(65 + value.choice) + '. ' + q.options[value.choice]) : '（未作答）';
      }
      if (q.type === 'multiple') {
        const arr = Array.isArray(value) ? value : [];
        return arr.length ? arr.map((i) => String.fromCharCode(65 + i)).join('、') : '（未作答）';
      }
      if (q.type === 'single' || q.type === 'boolean') {
        if (typeof value !== 'number') return '（未作答）';
        return String.fromCharCode(65 + value) + '. ' + (q.options[value] || '');
      }
      const s = String(value == null ? '' : value).trim();
      return s || '（未作答）';
    }
    const MAX_Q_IMAGES = 8;
    const MAX_FORM_IMAGES = 12;
    const MAX_IMG_BYTES = 12 * 1024 * 1024;
    function imageRoomFor(images, reservations, qid) {
      const totalExisting = Object.values(images || {}).reduce((n, arr) => n + (Array.isArray(arr) ? arr.length : 0), 0);
      const totalReserved = Object.values(reservations || {}).reduce((n, v) => n + (Number(v) > 0 ? Number(v) : 0), 0);
      const qExisting = (images && Array.isArray(images[qid]) ? images[qid].length : 0) + (Number(reservations && reservations[qid]) > 0 ? Number(reservations[qid]) : 0);
      const roomQ = Math.max(0, MAX_Q_IMAGES - qExisting);
      const roomAll = Math.max(0, MAX_FORM_IMAGES - totalExisting - totalReserved);
      return { room: Math.min(roomQ, roomAll), roomQ, roomAll };
    }
    function AnswerComposer(props) {
      const { q, text, images, submitted, busy, dragOver, notice, onText, onFiles, onRemove, onDragEnter, onDragLeave, onDrop, imageTotal } = props;
      const taRef = useRef(null);
      const lines = String(text || '').split('\n');
      const rows = Math.max(1, lines.length);
      const longest = lines.reduce((m, line) => Math.max(m, line.length), 0);
      // Starts as a narrow single-line box, then widens with more lines / longer text (and grows in height).
      const width = submitted ? 100 : Math.max(50, Math.min(100, 50 + (rows - 1) * 16 + Math.max(0, longest - 14) * 0.7));
      useEffect(() => {
        const el = taRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = Math.min(180, Math.max(30, el.scrollHeight)) + 'px';
      }, [text, width, images.length]);
      const placeholder = q.type === 'fill' ? '输入答案；可拖入或粘贴过程图片'
        : q.type === 'text' ? '写出你的思路或答案；可拖入或粘贴图片'
          : q.type === 'combo' ? '自选答案或补充思路（可拖入/粘贴图片）'
            : '补充思路或作答说明（可选）；支持拖入、粘贴图片';
      const onPaste = (e) => {
        if (submitted) return;
        const dt = e.clipboardData;
        if (!dt) return;
        const files = [];
        if (dt.files && dt.files.length) {
          for (const f of Array.from(dt.files)) if (/^image\//i.test(f.type || '')) files.push(f);
        }
        if (!files.length && dt.items) {
          for (const it of Array.from(dt.items)) {
            if (it.kind === 'file' && /^image\//i.test(it.type || '')) { const f = it.getAsFile(); if (f) files.push(f); }
          }
        }
        if (files.length) { e.preventDefault(); onFiles(files); }
      };
      return h('div', {
        className: 'tch-compose' + (dragOver ? ' over' : '') + (submitted ? ' done' : ''),
        style: { width: width + '%' },
        onDragEnter, onDragOver: onDragEnter, onDragLeave, onDrop
      },
        h('div', { className: 'tch-compose-row' },
          h('textarea', {
            ref: taRef, className: 'tch-compose-input', rows: 1, value: text == null ? '' : text, readOnly: submitted, placeholder,
            onChange: (e) => { if (!submitted) onText(e.target.value); }, onPaste
          }),
          !submitted ? h('label', { className: 'tch-compose-add', title: '添加图片（每题最多 ' + MAX_Q_IMAGES + ' 张，整个表单最多 ' + MAX_FORM_IMAGES + ' 张）', 'aria-label': '添加图片' },
            busy ? '…' : '＋',
            h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif,image/bmp', multiple: true, style: { display: 'none' }, onChange: (e) => { const f = e.target.files; onFiles(f); e.target.value = ''; } })
          ) : null
        ),
        images.length ? h('div', { className: 'tch-thumbs' }, images.map((im, ii) => h('figure', { className: 'tch-thumb', key: im.id, title: im.name || ('作答图片 ' + (ii + 1)) },
          h('img', { src: im.thumb, alt: im.name || ('作答图片 ' + (ii + 1)) }),
          !submitted ? h('button', { type: 'button', className: 'tch-thumb-x', 'aria-label': '移除 ' + (im.name || '图片'), onClick: () => onRemove(im.id) }, '×') : null
        ))) : null,
        imageTotal > 0 ? h('div', { className: 'tch-muted', style: { fontSize: 11.5, marginTop: 4 } }, '整个表单图片 ' + imageTotal + '/' + MAX_FORM_IMAGES + ' 张（每题最多 ' + MAX_Q_IMAGES + ' 张）') : null,
        notice ? h('div', { className: 'tch-drop-err' }, notice) : null
      );
    }

    const quizAutoControllers = new Set();
    const quizLatestDoneTurn = new Map();
    function quizTurnOf(el) {
      let node = el;
      while (node && node.nodeType === 1) {
        const raw = node.getAttribute && node.getAttribute('data-chat-turn');
        if (raw != null && raw !== '') { const n = Number(raw); return Number.isFinite(n) ? n : null; }
        node = node.parentElement;
      }
      return null;
    }
    function quizAutoCollapseTurn(sessionId, turn) {
      const sid = String(sessionId || '');
      const n = Number(turn);
      if (!Number.isFinite(n)) return;
      const prev = quizLatestDoneTurn.get(sid);
      if (prev === undefined || n > prev) quizLatestDoneTurn.set(sid, n);
      for (const c of Array.from(quizAutoControllers)) {
        if (c.sessionId !== sid) continue;
        const t = quizTurnOf(c.el);
        if (t !== null && t < n) c.collapse();
      }
    }
    function QuizTurnTail(props) {
      const sid = props.sessionId;
      const turn = props.turn;
      const turnNo = turn && typeof turn === 'object' ? turn.turn : undefined;
      const ended = Boolean(turn && typeof turn === 'object' && turn.end !== undefined);
      useEffect(() => { if (ended && turnNo != null) quizAutoCollapseTurn(sid, turnNo); }, [sid, turnNo, ended]);
      return null;
    }

    function stableTextHash(text) {
      let h1 = 0x811c9dc5;
      let h2 = 0x9e3779b9;
      for (let i = 0; i < text.length; i += 1) {
        const c = text.charCodeAt(i);
        h1 = Math.imul(h1 ^ c, 16777619);
        h2 = Math.imul(h2 ^ c, 2246822519);
      }
      return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
    }
    function quizContentHash(questions) {
      return stableTextHash(JSON.stringify(questions.map((q) => [q.id, q.type, q.question, q.options, q.customLabel, q.answer, q.explanation, q.steps, q.source, q.points])));
    }
    function quizStoreKey(sessionId, title, questions, instanceKey) {
      return 'dsh-teaching:quiz:v3:' + String(sessionId || '') + ':' + String(title || '') + ':' + questions.length + ':' + quizContentHash(questions) + ':' + (instanceKey ? stableTextHash(String(instanceKey)) : 'base');
    }

    function QuizBody(props) {
      const raw = props.raw;
      const normalized = useMemo(() => {
        const qs = Array.isArray(raw.questions) ? raw.questions.filter((q) => q && typeof q === 'object') : [];
        const localOnly = raw.sendToAgent === false || raw.localOnly === true;
        return { title: String(raw.title || '随堂练习'), questions: qs.map(normalizeQuestion), sendToAgent: !localOnly, intro: String(raw.intro || ''), pass: Number(raw.pass) };
      }, [raw]);
      const questions = normalized.questions;
      const storeKey = quizStoreKey(props.sessionId, normalized.title, questions, props.instanceKey);
      const savedState = (() => { try { return JSON.parse(localStorage.getItem(storeKey) || 'null'); } catch { return null; } })();
      const [answers, setAnswers] = useState(() => savedState && savedState.answers ? savedState.answers : {});
      const [notes, setNotes] = useState(() => {
        if (savedState && savedState.notes && typeof savedState.notes === 'object') return savedState.notes;
        const init = {};
        const prior = savedState && savedState.answers && typeof savedState.answers === 'object' ? savedState.answers : {};
        questions.forEach((q) => {
          const v = prior[q.id];
          if ((q.type === 'fill' || q.type === 'text') && typeof v === 'string') init[q.id] = v;
          else if (q.type === 'combo' && v && typeof v === 'object' && typeof v.text === 'string') init[q.id] = v.text;
        });
        return init;
      });
      const [submitted, setSubmitted] = useState(() => Boolean(savedState && savedState.submitted));
      const [images, setImages] = useState(() => savedState && savedState.images && typeof savedState.images === 'object' ? savedState.images : {});
      const imagesRef = useRef(images);
      const imageReservationsRef = useRef({});
      const [collapsed, setCollapsed] = useState(false);
      const rootRef = useRef(null);
      const originalsRef = useRef(new Map());
      const [dragQ, setDragQ] = useState(null);
      const [busyQ, setBusyQ] = useState(null);
      const [imgNotice, setImgNotice] = useState({});
      const [sent, setSent] = useState(false);
      const [sending, setSending] = useState(false);
      const sendingRef = useRef(false);
      const [sendError, setSendError] = useState(false);
      useEffect(() => { try { localStorage.setItem(storeKey, JSON.stringify({ answers, submitted, images, notes })); } catch {} }, [answers, submitted, images, notes, storeKey]);
      const results = questions.map((q) => graded(q, answers[q.id]));
      const autoCount = results.filter((r) => r.correct !== null).length;
      const correctCount = results.filter((r) => r.correct === true).length;
      const wrongCount = results.filter((r) => r.correct === false).length;
      const totalImages = Object.values(images).reduce((n, arr) => n + (Array.isArray(arr) ? arr.length : 0), 0);

      const setAnswer = (q, value) => setAnswers((prev) => ({ ...prev, [q.id]: value }));
      const setNote = (q, value) => {
        setNotes((prev) => ({ ...prev, [q.id]: value }));
        if (q.type === 'fill' || q.type === 'text') setAnswer(q, value);
        else if (q.type === 'combo' && answers[q.id] && typeof answers[q.id] === 'object' && answers[q.id].choice === q.options.length) setAnswer(q, { choice: q.options.length, text: value });
      };
      const renderImage = (file, maxSide, quality) => new Promise((resolve, reject) => {
        if (!file || !/^image\/(png|jpeg|jpg|webp|gif|bmp)$/i.test(file.type || '')) { reject(new Error('只支持 PNG / JPEG / WebP / GIF / BMP 图片')); return; }
        if (file.size > MAX_IMG_BYTES) { reject(new Error('单张图片不能超过 12 MB')); return; }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('读取图片失败'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('图片解码失败'));
          img.onload = () => {
            try {
              const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
              const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
              const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
              const canvas = document.createElement('canvas');
              canvas.width = w; canvas.height = h;
              const g = canvas.getContext('2d');
              g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
              resolve(canvas.toDataURL('image/jpeg', quality));
            } catch { reject(new Error('处理图片失败')); }
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });
      const commitImages = (next) => { imagesRef.current = next; setImages(next); };
      const addImages = async (q, fileList) => {
        const files = Array.from(fileList || []);
        if (!files.length || submitted) return;
        const { room, roomQ, roomAll } = imageRoomFor(imagesRef.current, imageReservationsRef.current, q.id);
        if (!room) {
          setImgNotice((p) => ({ ...p, [q.id]: roomQ <= roomAll ? '每题最多拖入 ' + MAX_Q_IMAGES + ' 张图片' : '整个表单最多上传 ' + MAX_FORM_IMAGES + ' 张图片' }));
          return;
        }
        const accepted = files.slice(0, room);
        const cutoff = files.length > accepted.length ? (roomQ <= roomAll ? '每题最多 ' + MAX_Q_IMAGES + ' 张，仅保留前 ' + room + ' 张' : '整个表单最多 ' + MAX_FORM_IMAGES + ' 张，仅保留前 ' + room + ' 张') : '';
        if (accepted.length) imageReservationsRef.current[q.id] = (Number(imageReservationsRef.current[q.id]) || 0) + accepted.length;
        setBusyQ(q.id); setImgNotice((p) => ({ ...p, [q.id]: cutoff }));
        const added = [];
        let errorText = '';
        try {
          for (const f of accepted) {
            try {
              const thumb = await renderImage(f, 360, 0.72);
              const original = await renderImage(f, 1400, 0.86);
              const id = 'img-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
              originalsRef.current.set(id, { dataUrl: original, name: String(f.name || 'image.jpg').slice(0, 120) });
              added.push({ id, name: String(f.name || 'image.jpg').slice(0, 120), type: 'image/jpeg', thumb, size: f.size });
            } catch (err) { errorText = String(err && err.message ? err.message : err); }
          }
        } finally {
          const left = (Number(imageReservationsRef.current[q.id]) || 0) - accepted.length;
          if (left > 0) imageReservationsRef.current[q.id] = left; else delete imageReservationsRef.current[q.id];
          if (added.length) {
            const latest = imagesRef.current;
            commitImages({ ...latest, [q.id]: [...(latest[q.id] || []), ...added].slice(0, MAX_Q_IMAGES) });
          }
          if (errorText || cutoff) setImgNotice((p) => ({ ...p, [q.id]: errorText || cutoff }));
          setBusyQ((cur) => cur === q.id ? null : cur);
        }
      };
      const removeImage = (q, imgId) => {
        originalsRef.current.delete(imgId);
        const latest = imagesRef.current;
        commitImages({ ...latest, [q.id]: (latest[q.id] || []).filter((im) => im.id !== imgId) });
      };
      const toggleMultiple = (q, idx) => {
        const cur = Array.isArray(answers[q.id]) ? answers[q.id] : [];
        const next = cur.includes(idx) ? cur.filter((x) => x !== idx) : [...cur, idx].sort((a, b) => a - b);
        setAnswer(q, next);
      };
      const sendSubmission = async () => {
        if (sendingRef.current) return;
        sendingRef.current = true;
        setSending(true);
        setSendError(false);
        try {
          const lines = ['【表单作答】' + normalized.title];
          questions.forEach((q, i) => {
            lines.push((i + 1) + '. ' + q.question);
            const v = answers[q.id];
            const noteText = String(notes[q.id] == null ? '' : notes[q.id]).trim();
            const imgCount = (images[q.id] || []).length;
            const blank = q.type === 'combo' ? (!v || typeof v !== 'object' || (v.choice === q.options.length ? !String(v.text || '').trim() : typeof v.choice !== 'number')) : (v === undefined || v === null || (Array.isArray(v) && !v.length) || (typeof v === 'string' && !v.trim()));
            lines.push('作答：' + (blank ? (imgCount || ((q.type === 'single' || q.type === 'boolean' || q.type === 'multiple') && noteText) ? '（未选/未填，见下方补充作答或图片）' : '（未填，按默认处理）') : selectedLabel(q, v)));
            const customCombo = q.type === 'combo' && v && typeof v === 'object' && v.choice === q.options.length;
            if (!customCombo && q.type !== 'fill' && q.type !== 'text' && noteText) lines.push('补充作答：' + noteText);
            if (imgCount) lines.push('本题附有作答图片 ' + imgCount + ' 张（请查看本条消息内嵌图片）。');
            const r = results[i];
            if (r && r.correct === true) lines.push('本地判定：正确');
            else if (r && r.correct === false) lines.push('本地判定：错误（请针对学生的思路和错因批改讲解）');
            else lines.push('本地判定：主观/待老师批改');
          });
          lines.push('本地自动判分：' + correctCount + '/' + autoCount + (questions.length > autoCount ? '（另有 ' + (questions.length - autoCount) + ' 道主观题）' : ''));
          const attachments = [];
          questions.forEach((q, i) => {
            (images[q.id] || []).forEach((im) => {
              const orig = originalsRef.current.get(im.id);
              attachments.push({ questionIndex: i + 1, question: q.question, name: orig ? orig.name : (im.name || 'image.jpg'), mime: 'image/jpeg', dataUrl: orig ? orig.dataUrl : im.thumb });
            });
          });
          const sid = String(props.sessionId || '');
          if (!sid) throw new Error('missing sessionId');
          const r = await fetch('/dsh-teaching/form-submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: sid, text: lines.join('\n'), attachments }) });
          const data = await r.json().catch(() => ({}));
          if (!r.ok || !data.ok || !data.delivered) throw new Error(data.error || ('HTTP ' + r.status));
          setSent(true);
        } catch { setSendError(true); }
        finally { sendingRef.current = false; setSending(false); }
      };
      const submit = () => {
        if (submitted || sendingRef.current) return;
        setSubmitted(true);
        if (normalized.sendToAgent) sendSubmission();
      };
      const reset = () => { setAnswers({}); setNotes({}); commitImages({}); originalsRef.current.clear(); setImgNotice({}); setSubmitted(false); setSent(false); setSendError(false); };
      useEffect(() => {
        const el = rootRef.current;
        if (!el) return undefined;
        const controller = { sessionId: String(props.sessionId || ''), el, collapse: () => setCollapsed(true) };
        quizAutoControllers.add(controller);
        const latest = quizLatestDoneTurn.get(controller.sessionId);
        const ownTurn = quizTurnOf(el);
        if (latest !== undefined && ownTurn !== null && ownTurn < latest) setCollapsed(true);
        return () => { quizAutoControllers.delete(controller); };
      }, [props.sessionId]);
      const toggleCollapsed = () => setCollapsed((v) => !v);
      const collapseButton = h('button', { type: 'button', className: 'tch-btn ghost', style: { padding: '3px 11px', fontSize: 12, borderRadius: 999 }, 'aria-expanded': 'true', onClick: toggleCollapsed }, '收起');
      const collapseFooter = collapsed ? null : h('div', { key: 'collapse', className: 'tch-quiz-collapse-bar', style: { display: 'flex', justifyContent: 'flex-end', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--tch-border2)' } }, collapseButton);
      const expandCardProps = collapsed ? {
        role: 'button', tabIndex: 0, 'aria-expanded': 'false', 'data-collapsed': '1',
        onClick: (e) => { if (e.target && e.target.closest && e.target.closest('button,a,input,textarea,select')) return; setCollapsed(false); },
        onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCollapsed(false); } }
      } : { 'data-collapsed': '0' };
      // The host composer listens for drag events on document and keeps its own
      // depth counter. Stop those events at the quiz boundary and reset the host
      // overlay through its native window dragend listener when the drag enters
      // or is consumed here, so an in-quiz drop never leaves DSH blurred behind
      // “文件或图片拖动到此处即可添加”.
      const resetHostDrag = () => { try { window.dispatchEvent(new Event('dragend')); } catch {} };
      const hasFiles = (e) => Boolean(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files'));

      if (!questions.length) {
        if (!normalized.sendToAgent) return h('div', { ref: rootRef, className: 'tch-root tch-card', 'data-tch-quiz-card': '1', ...expandCardProps },
          h('div', { className: 'tch-head' },
            h('div', { className: 'tch-title' }, h(MathText, { text: normalized.title })),
            h('div', { className: 'tch-row' }, h(Pill, { tone: 'gray' }, '0 题'))
          ),
          collapsed ? null : h('div', { className: 'tch-muted' }, '表单里还没有题目（questions 为空）。'),
          collapseFooter
        );
        return h('div', { ref: rootRef, className: 'tch-root tch-card', 'data-tch-quiz-card': '1', ...expandCardProps },
          h('div', { className: 'tch-head' },
            h('div', { className: 'tch-title' }, h(MathText, { text: normalized.title })),
            h('div', { className: 'tch-row' },
              submitted ? h(Pill, { tone: sending ? 'blue' : (sendError ? 'red' : (sent ? 'green' : 'gray')) }, sending ? '发送中…' : (sendError ? '未送达' : (sent ? '老师已收到' : '已提交'))) : h(Pill, { tone: 'purple' }, '空表单')
            )
          ),
          collapsed ? null : [
            h('div', { key: 'empty', className: 'tch-muted', style: { marginBottom: 12 } }, '此表单没有题目，可以直接提交跳过。'),
            submitted ? h('div', { key: 'done', className: 'tch-row', style: { justifyContent: 'space-between', gap: 8 } },
              sendError && !sent ? h(Pill, { tone: 'red' }, '未送达，请重试') : null,
              h('div', { className: 'tch-row', style: { gap: 8, marginLeft: 'auto' } },
                sendError && !sent ? h('button', { type: 'button', className: 'tch-btn primary', disabled: sending, onClick: sendSubmission }, sending ? '发送中…' : '重试发送') : null,
                h('button', { type: 'button', className: 'tch-btn ghost', disabled: sending, onClick: reset }, '重新作答')
              )
            ) : h('button', { key: 'submit', type: 'button', className: 'tch-btn primary block', onClick: submit }, '直接提交')
          ],
          collapseFooter
        );
      }

      return h('div', { ref: rootRef, className: 'tch-root tch-card', 'data-tch-quiz-card': '1', ...expandCardProps },
        h('div', { className: 'tch-head' },
          h('div', { className: 'tch-title' }, h(MathText, { text: normalized.title })),
          h('div', { className: 'tch-row' },
            h(Pill, { tone: 'gray' }, questions.length + ' 题'),
            submitted ? h(Pill, { tone: correctCount === autoCount && wrongCount === 0 ? 'green' : 'orange' }, '已提交') : (normalized.sendToAgent ? h(Pill, { tone: 'purple' }, '提交后发送给老师') : h(Pill, { tone: 'gray' }, '仅本地判分'))
          )
        ),
        collapsed ? null : [
          normalized.intro ? h('div', { key: 'intro', className: 'tch-sub', style: { marginBottom: 8 } }, h(MathText, { text: normalized.intro })) : null,
          questions.map((q, qi) => {
          const value = answers[q.id];
          const res = results[qi];
          const label = QUIZ_TYPES[q.type] || q.type;
          let optionNodes = null;
          if (q.type === 'single' || q.type === 'boolean' || q.type === 'multiple' || q.type === 'combo') {
            const customIdx = q.options.length;
            const nodes = q.options.map((opt, oi) => {
              const selected = q.type === 'multiple' ? (Array.isArray(value) && value.includes(oi)) : (q.type === 'combo' ? Boolean(value && typeof value === 'object' && value.choice === oi) : value === oi);
              const expected = answerIndices(q).includes(oi);
              let cls = 'tch-opt';
              if (q.type === 'multiple') cls += ' multi';
              if (selected) cls += ' sel';
              if (submitted) {
                if (q.type !== 'combo' || (q.type === 'combo' && answerIndices(q).length)) {
                  if (expected && q.type !== 'text' && answerIndices(q).length) cls += ' ok';
                  else if (selected && res.correct === false) cls += ' bad';
                }
              }
              const disabled = submitted;
              return h('button', {
                key: oi, type: 'button', className: cls, disabled,
                onClick: () => {
                  if (submitted) return;
                  if (q.type === 'multiple') toggleMultiple(q, oi);
                  else if (q.type === 'combo') setAnswer(q, { choice: oi, text: String(notes[q.id] || '') });
                  else setAnswer(q, value === oi ? undefined : oi);
                }
              },
                h('span', { className: 'tch-dot' }, h('i', null)),
                h('span', { className: 'tch-opt-label' }, h('span', { style: { fontWeight: 650, marginRight: 6 } }, String.fromCharCode(65 + oi) + '.'), h(MathText, { text: opt }))
              );
            });
            if (q.type === 'combo') {
              const customSelected = Boolean(value && typeof value === 'object' && value.choice === customIdx);
              nodes.push(h('div', { key: 'custom', style: { padding: '2px 0 0' } },
                h('button', {
                  type: 'button', disabled: submitted, className: 'tch-opt' + (customSelected ? ' sel' : ''),
                  onClick: () => { if (!submitted) setAnswer(q, { choice: customIdx, text: (value && typeof value === 'object' && value.text) || '' }); }
                },
                  h('span', { className: 'tch-dot' }, h('i', null)),
                  h('span', { className: 'tch-opt-label' }, h('span', { style: { fontWeight: 650, marginRight: 6 } }, String.fromCharCode(65 + customIdx) + '.'), h(MathText, { text: q.customLabel || '其他（自行填写）' }))
                ),
                null
              ));
            }
            optionNodes = h('div', { className: 'tch-opts' }, nodes);
          }
          const yourText = q.type === 'fill' || q.type === 'text' ? String(value || '').trim() : selectedLabel(q, value);
          const ansBlock = submitted ? h('div', { className: 'tch-answer ' + (res.correct === true ? 'ok' : res.correct === false ? 'bad' : '') },
            q.type === 'text'
              ? h('div', { className: 'tch-row', style: { marginBottom: 6 } }, h(Pill, { tone: 'purple' }, '参考答案'), h('span', { className: 'tch-muted' }, '对照后自评'))
              : h('div', { className: 'tch-row', style: { marginBottom: 6 } },
                  res.correct === true ? h(Pill, { tone: 'green' }, '正确') : (res.correct === false ? h(Pill, { tone: 'red' }, '错误') : h(Pill, { tone: 'gray' }, '参考答案')),
                  res.correct === false ? h('span', { className: 'tch-muted' }, '你的答案：', h(MathText, { text: yourText })) : null
                ),
            h('div', null, h('b', null, '参考答案：'), h(MathText, { text: answerText(q) || '（未提供）' })),
            q.explanation ? h('div', { style: { marginTop: 6 } }, h('b', null, '解析：'), h(MathText, { text: q.explanation, inline: false })) : null,
            q.steps.length ? h('div', { style: { marginTop: 6 } }, h('b', null, '解题步骤：'), h('ol', { style: { margin: '4px 0 0', paddingLeft: 20 } }, q.steps.map((s, si) => h('li', { key: si, style: { margin: '2px 0' } }, h(MathText, { text: s, inline: false }))))) : null,
            q.source ? h('div', { style: { marginTop: 6 } }, h('b', null, '来源：'), isUrl(q.source) ? h('a', { className: 'tch-link', href: q.source, target: '_blank', rel: 'noreferrer noopener' }, q.source) : q.source) : null,
            null
          ) : null;
          return h('div', { className: 'tch-q', key: q.id },
            h('div', { className: 'tch-qtitle' },
              h('span', { className: 'tch-qtext' }, (qi + 1) + '. ', h(MathText, { text: q.question })),
              h(Pill, { tone: q.type === 'text' ? 'purple' : 'blue' }, label)
            ),
            optionNodes,
            h(AnswerComposer, {
              key: 'composer-' + q.id, q, text: notes[q.id] == null ? '' : notes[q.id], images: images[q.id] || [], submitted,
              busy: busyQ === q.id, dragOver: dragQ === q.id, notice: imgNotice[q.id] || '', imageTotal: totalImages,
              onText: (value) => setNote(q, value), onFiles: (files) => addImages(q, files), onRemove: (imgId) => removeImage(q, imgId),
              onDragEnter: (e) => { if (submitted || !hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); try { e.dataTransfer.dropEffect = 'copy'; } catch {} if (dragQ !== q.id) { resetHostDrag(); setDragQ(q.id); } },
              onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) { e.stopPropagation(); setDragQ((cur) => cur === q.id ? null : cur); } },
              onDrop: (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); resetHostDrag(); setDragQ(null); if (!submitted) addImages(q, e.dataTransfer && e.dataTransfer.files); }
            }),
            ansBlock
          );
          }),
          submitted ? h('div', { key: 'result', className: 'tch-fade', style: { marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--tch-border2)' } },
          h('div', { className: 'tch-row', style: { justifyContent: 'space-between', marginBottom: 12, gap: 8 } },
            autoCount > 0 ? h('div', { className: 'tch-row', style: { gap: 10 } },
              h('span', { style: { fontSize: 24, fontWeight: 800, letterSpacing: '-.01em', lineHeight: 1.3, color: wrongCount === 0 ? '#1a9c6b' : 'var(--tch-text)' } }, '得分：' + correctCount + '/' + autoCount),
              wrongCount > 0 ? h(Pill, { tone: 'red' }, '错 ' + wrongCount + ' 题') : (autoCount > 0 ? h(Pill, { tone: 'green' }, '全部正确') : null)
            ) : h('span', { style: { fontSize: 16, fontWeight: 700 } }, '主观题请看参考答案自评'),
            normalized.sendToAgent ? (sending ? h(Pill, { tone: 'blue' }, '发送中…') : (sendError ? h(Pill, { tone: 'red' }, '未送达，请重试') : (sent ? h(Pill, { tone: 'green' }, '老师已收到') : null))) : null
          ),
          h('div', { className: 'tch-row', style: { gap: 8 } },
            normalized.sendToAgent && sendError && !sent ? h('button', { type: 'button', className: 'tch-btn primary', style: { flex: 1 }, disabled: sending, onClick: sendSubmission }, sending ? '发送中…' : '重试发送') : null,
            h('button', { type: 'button', className: 'tch-btn ghost', style: { flex: 1 }, disabled: sending, onClick: reset }, '重新作答')
          )
          ) : h('div', { key: 'submit', style: { marginTop: 18 } },
          h('button', { type: 'button', className: 'tch-btn primary block', onClick: submit }, normalized.sendToAgent ? '提交' : '提交并查看解析')
          )
        ],
        collapseFooter
      );
    }

    function QuizBlock(props) {
      const [instanceKey, setInstanceKey] = useState(null);
      const attachRef = useCallback((el) => {
        if (!el) return;
        const holder = typeof el.closest === 'function' ? el.closest('[data-chat-flow-key]') : null;
        setInstanceKey(holder ? String(holder.getAttribute('data-chat-flow-key') || '') : '');
      }, []);
      if (props.streaming) return h(Pending, { what: '表单' });
      const parsed = parseJSON(props.code);
      if (parsed.error) return h(SectionMessage, { tone: 'red' }, parsed.error);
      return h('div', { ref: attachRef, style: { display: 'contents' } },
        instanceKey === null ? null : h(QuizBody, { raw: parsed.value, sessionId: props.sessionId, inputActions: props.inputActions, instanceKey }));
    }

    // ---------- colorful knowledge cards ----------
    function KCardBody(props) {
      const raw = props.raw;
      const cards = Array.isArray(raw.cards) ? raw.cards.filter((c) => c && typeof c === 'object') : [raw];
      const renderBullets = (b) => { const arr = Array.isArray(b) ? b : toList(b); return arr.length ? h('ul', { style: { margin: '5px 0 0', paddingLeft: 18, lineHeight: 1.65, fontSize: 13.5 } }, arr.map((x, i) => h('li', { key: i, style: { margin: '2px 0' } }, h(MathText, { text: String(x), inline: false })))) : null; };
      const renderCard = (c, idx) => {
        const t = c.tone || ['blue', 'green', 'orange', 'purple', 'teal', 'pink'][idx % 6];
        const sections = Array.isArray(c.sections) ? c.sections : [];
        return h('article', { className: 'tch-kcard', key: idx, style: { ...cardTone(t), animationDelay: (idx * 55) + 'ms' } },
          h('div', { className: 'tch-row', style: { justifyContent: 'space-between', marginBottom: 4 } },
            h('div', { style: { fontSize: 15, fontWeight: 700, lineHeight: 1.45 } }, h(MathText, { text: c.title || ('知识卡 ' + (idx + 1)) })),
            c.badge ? h(Pill, { tone: t }, c.badge) : (c.subtitle ? h(Pill, { tone: t }, c.subtitle) : null)
          ),
          c.body ? h('div', { style: { fontSize: 13.5, lineHeight: 1.65 } }, h(MathText, { text: String(c.body), inline: false })) : null,
          renderBullets(c.bullets),
          c.formula ? h('div', { style: { marginTop: 8 } }, h(MathText, { text: String(c.formula), inline: false })) : null,
          sections.map((s, si) => h('div', { key: si, style: { marginTop: 8 } },
            s.title ? h('div', { style: { fontSize: 13, fontWeight: 650, marginBottom: 2 } }, h(MathText, { text: String(s.title) })) : null,
            s.body ? h('div', { style: { fontSize: 13.5, lineHeight: 1.65 } }, h(MathText, { text: String(s.body), inline: false })) : null,
            renderBullets(s.bullets),
            s.formula ? h('div', { style: { marginTop: 6 } }, h(MathText, { text: String(s.formula), inline: false })) : null,
            Array.isArray(s.pills) && s.pills.length ? h('div', { className: 'tch-row', style: { marginTop: 6 } }, s.pills.map((p, pi) => h(Pill, { key: pi, tone: t }, typeof p === 'string' ? p : (p.text || '')))) : null
          )),
          Array.isArray(c.pills) && c.pills.length ? h('div', { className: 'tch-row', style: { marginTop: 8 } }, c.pills.map((p, pi) => h(Pill, { key: pi, tone: t }, typeof p === 'string' ? p : (p.text || '')))) : null,
          c.footer ? h('div', { className: 'tch-muted', style: { marginTop: 8 } }, h(MathText, { text: String(c.footer) })) : null
        );
      };
      return h('div', { className: 'tch-root tch-card' },
        raw.title ? h('div', { className: 'tch-head' }, h('div', { className: 'tch-title' }, h(MathText, { text: String(raw.title) })), raw.subtitle ? h('span', { className: 'tch-sub' }, h(MathText, { text: String(raw.subtitle) })) : null) : null,
        h('div', { className: raw.layout === 'single' ? '' : 'tch-grid' }, cards.map(renderCard))
      );
    }
    function KCardBlock(props) {
      if (props.streaming) return h(Pending, { what: '知识卡片' });
      const parsed = parseJSON(props.code);
      if (parsed.error) return h(SectionMessage, { tone: 'red' }, parsed.error);
      return h(KCardBody, { raw: parsed.value });
    }

    // ---------- mind map ----------
    function MindMapNode(props) {
      const { node, depth, palette } = props;
      const isLeafString = typeof node === 'string' || typeof node === 'number';
      const title = isLeafString ? String(node) : String(node.title || node.name || node.label || node.text || '');
      const children = isLeafString ? [] : (Array.isArray(node.children) ? node.children : (Array.isArray(node.items) ? node.items : []));
      const color = palette[depth % palette.length];
      return h('li', { style: { listStyle: 'none' } },
        h('span', { className: 'tch-node' + (depth === 0 ? ' root' : ''), style: { '--node': color } }, h(MathText, { text: title })),
        children.length ? h('ul', { className: 'tch-tree', style: { marginTop: 6, marginBottom: 2 } }, children.map((child, i) => h(MindMapNode, { key: i, node: child, depth: depth + 1, palette }))) : null
      );
    }
    function MindMapBody(props) {
      const raw = props.raw;
      const root = Array.isArray(raw) ? { title: props.title || '思维导图', children: raw } : raw;
      const palette = [root.tone ? tone(root.tone) : '#4d6bfe', '#10b981', '#8b5cf6', '#f59e0b', '#14b8a6', '#ec4899'];
      return h('div', { className: 'tch-root tch-card' },
        h('div', { className: 'tch-scroll', style: { padding: '2px 0 4px' } },
          h('ul', { className: 'tch-tree root', style: { minWidth: 240 } },
            h(MindMapNode, { node: root, depth: 0, palette })
          )
        )
      );
    }
    function MindMapBlock(props) {
      if (props.streaming) return h(Pending, { what: '思维导图' });
      const parsed = parseJSON(props.code);
      if (parsed.error) return h(SectionMessage, { tone: 'red' }, parsed.error);
      return h(MindMapBody, { raw: parsed.value });
    }

    // ---------- knowledge graph ----------
    function graphLayout(graph) {
      const nodes = Array.isArray(graph.nodes) ? graph.nodes.filter((n) => n && (n.id !== undefined || n.label !== undefined)) : [];
      const list = nodes.map((n, i) => ({ ...n, id: String(n.id !== undefined ? n.id : ('n' + i)), label: String(n.label || n.name || n.id || ('节点 ' + (i + 1))) }));
      const byId = new Map(list.map((n) => [n.id, n]));
      const edges = (Array.isArray(graph.edges) ? graph.edges : []).map((e) => ({ from: String(e.from !== undefined ? e.from : e.source), to: String(e.to !== undefined ? e.to : e.target), label: e.label ? String(e.label) : '' })).filter((e) => byId.has(e.from) && byId.has(e.to));
      const level = new Map(list.map((n) => [n.id, 0]));
      const indeg = new Map(list.map((n) => [n.id, 0]));
      const adj = new Map(list.map((n) => [n.id, []]));
      edges.forEach((e) => { indeg.set(e.to, (indeg.get(e.to) || 0) + 1); adj.get(e.from).push(e.to); });
      const queue = list.filter((n) => (indeg.get(n.id) || 0) === 0).map((n) => n.id);
      const visited = new Set();
      while (queue.length) {
        const id = queue.shift();
        if (visited.has(id)) continue;
        visited.add(id);
        for (const next of adj.get(id) || []) {
          level.set(next, Math.max(level.get(next) || 0, (level.get(id) || 0) + 1));
          indeg.set(next, (indeg.get(next) || 0) - 1);
          if (indeg.get(next) === 0) queue.push(next);
        }
      }
      for (const n of list) if (!visited.has(n.id)) level.set(n.id, 0);
      const groups = new Map();
      for (const n of list) { const l = level.get(n.id) || 0; if (!groups.has(l)) groups.set(l, []); groups.get(l).push(n); }
      const levels = [...groups.keys()].sort((a, b) => a - b);
      const maxLevel = levels.length ? Math.max(...levels) : 0;
      const maxRows = Math.max(1, ...levels.map((l) => groups.get(l).length));
      const colW = 200, rowH = 66, pad = 26, nodeW = 146, nodeH = 40;
      const W = Math.max(500, pad * 2 + (maxLevel + 1) * colW);
      const H = Math.max(180, pad * 2 + maxRows * rowH);
      const pos = new Map();
      for (const l of levels) {
        const group = groups.get(l);
        const offsetY = (H - group.length * rowH) / 2;
        group.forEach((n, i) => {
          const x = pad + l * colW + nodeW / 2;
          const y = offsetY + i * rowH + nodeH / 2;
          pos.set(n.id, { x, y });
        });
      }
      return { list, edges, pos, W, H, nodeW, nodeH };
    }
    const GRAPH_PALETTE = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#14b8a6', '#ec4899', '#ef4444', '#d9a406'];
    function KGraphBody(props) {
      const graph = props.raw;
      const { list, edges, pos, W, H, nodeW, nodeH } = useMemo(() => graphLayout(graph), [graph]);
      const colorOf = (n) => { if (n.tone) return tone(n.tone); const key = String(n.group || n.category || n.label || ''); let hash = 0; for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0; return GRAPH_PALETTE[hash % GRAPH_PALETTE.length]; };
      return h('div', { className: 'tch-root tch-card' },
        graph.title ? h('div', { className: 'tch-head' }, h('div', { className: 'tch-title' }, h(MathText, { text: String(graph.title) })), graph.subtitle ? h('span', { className: 'tch-sub' }, h(MathText, { text: String(graph.subtitle) })) : null) : null,
        h('div', { className: 'tch-scroll' },
          h('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: { minWidth: Math.min(W, 560), height: 'auto', display: 'block' }, role: 'img', 'aria-label': graph.title || '知识图谱' },
            h('defs', null, h('marker', { id: 'tch-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, h('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: 'var(--tch-text3,#9ca3af)' }))),
            edges.map((e, i) => {
              const a = pos.get(e.from), b = pos.get(e.to);
              if (!a || !b) return null;
              const x1 = a.x + nodeW / 2, y1 = a.y, x2 = b.x - nodeW / 2, y2 = b.y;
              const dx = Math.max(30, Math.abs(x2 - x1) / 2);
              const d = 'M ' + x1 + ' ' + y1 + ' C ' + (x1 + dx) + ' ' + y1 + ', ' + (x2 - dx) + ' ' + y2 + ', ' + x2 + ' ' + y2;
              return h('g', { key: i },
                h('path', { d, fill: 'none', stroke: 'var(--tch-border, #cbd5e1)', strokeWidth: 1.6, markerEnd: 'url(#tch-arrow)' }),
                e.label ? h('foreignObject', { x: (x1 + x2) / 2 - 70, y: (y1 + y2) / 2 - 24, width: 140, height: 24, style: { overflow: 'visible' } }, h('div', { style: { display: 'flex', justifyContent: 'center', fontSize: 11, lineHeight: '20px', color: 'var(--tch-text2,#6b7280)', whiteSpace: 'nowrap' } }, h(MathText, { text: e.label }))) : null
              );
            }),
            list.map((n) => {
              const p = pos.get(n.id);
              const c = colorOf(n);
              return h('g', { key: n.id },
                h('rect', { x: p.x - nodeW / 2, y: p.y - nodeH / 2, width: nodeW, height: nodeH, rx: 12, fill: 'color-mix(in srgb, ' + c + ' 16%, var(--tch-bg, #fff))', stroke: 'color-mix(in srgb, ' + c + ' 55%, transparent)', strokeWidth: 1.4 }),
                h('foreignObject', { x: p.x - nodeW / 2 + 5, y: p.y - nodeH / 2, width: nodeW - 10, height: nodeH, style: { overflow: 'visible' } }, h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: 12.5, fontWeight: 600, lineHeight: 1.25, color: 'var(--tch-text,#1f2937)', textAlign: 'center', whiteSpace: 'nowrap' } }, h(MathText, { text: n.label }))),
                n.note ? h('title', null, n.label + '：' + n.note) : h('title', null, n.label)
              );
            })
          )
        ),
        list.some((n) => n.note) ? h('div', { className: 'tch-row', style: { marginTop: 8 } }, list.filter((n) => n.note).map((n, i) => h(Pill, { key: i, tone: n.tone || 'gray' }, n.label + '：' + n.note))) : null
      );
    }
    function KGraphBlock(props) {
      if (props.streaming) return h(Pending, { what: '知识图谱' });
      const parsed = parseJSON(props.code);
      if (parsed.error) return h(SectionMessage, { tone: 'red' }, parsed.error);
      if (!Array.isArray(parsed.value.nodes) || !parsed.value.nodes.length) return h(SectionMessage, { tone: 'red' }, '知识图谱需要 nodes 数组');
      return h(KGraphBody, { raw: parsed.value });
    }

    // ---------- timetable ----------
    function TimetableBody(props) {
      const raw = props.raw;
      if (Array.isArray(raw.columns) && Array.isArray(raw.rows)) {
        return h('div', { className: 'tch-root tch-card' },
          raw.title ? h('div', { className: 'tch-head' }, h('div', { className: 'tch-title' }, h(MathText, { text: String(raw.title) }))) : null,
          h('div', { className: 'tch-scroll' },
            h('table', { className: 'tch-table', style: { minWidth: Math.max(360, raw.columns.length * 120) } },
              h('thead', null, h('tr', null, raw.columns.map((c, i) => h('th', { key: i }, h(MathText, { text: typeof c === 'string' ? c : (c.title || c.label || '') }))))),
              h('tbody', null, raw.rows.map((row, ri) => h('tr', { key: ri }, (Array.isArray(row) ? row : raw.columns.map((c) => row && typeof c === 'object' ? row[c.key] : row[c])).map((cell, ci) => {
                const text = typeof cell === 'string' ? cell : (cell && cell.text ? cell.text : JSON.stringify(cell ?? ''));
                return h('td', { key: ci }, h(MathText, { text: String(text) }));
              })))),
            )
          )
        );
      }
      const items = Array.isArray(raw.items) ? raw.items.filter((x) => x && typeof x === 'object') : [];
      const days = Array.isArray(raw.days) && raw.days.length ? raw.days : Array.from(new Set(items.map((x) => x.day || x.weekday || '未定'))).filter(Boolean);
      const columns = days.length ? days : ['周一', '周二', '周三', '周四', '周五'];
      return h('div', { className: 'tch-root tch-card' },
        raw.title ? h('div', { className: 'tch-head' }, h('div', { className: 'tch-title' }, h(MathText, { text: String(raw.title) })), raw.subtitle ? h('span', { className: 'tch-sub' }, h(MathText, { text: String(raw.subtitle) })) : null) : null,
        h('div', { className: 'tch-scroll' },
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(' + columns.length + ', minmax(132px, 1fr))', gap: 10, minWidth: columns.length * 140 } },
            columns.map((day, di) => {
              const dayItems = items.filter((x) => (x.day || x.weekday || '未定') === day);
              return h('div', { key: di, style: { display: 'flex', flexDirection: 'column', gap: 8 } },
                h('div', { style: { textAlign: 'center' } }, h(Pill, { tone: di === 0 ? 'blue' : di === 1 ? 'green' : di === 2 ? 'orange' : di === 3 ? 'purple' : 'teal' }, String(day))),
                dayItems.length ? dayItems.map((it, ii) => {
                  const t = it.tone || ['blue', 'green', 'orange', 'purple', 'teal', 'pink'][ii % 6];
                  return h('div', { key: ii, className: 'tch-kcard', style: { ...cardTone(t), padding: '10px 11px' } },
                    it.start || it.end ? h('div', { className: 'tch-mono', style: { fontSize: 12, fontWeight: 650, opacity: .85, marginBottom: 2 } }, h(MathText, { text: (it.start || '') + (it.end ? '–' + it.end : '') })) : null,
                    h('div', { style: { fontSize: 13.5, fontWeight: 650, lineHeight: 1.45 } }, h(MathText, { text: String(it.title || it.subject || '学习') })),
                    it.subject && it.title ? h('div', { style: { fontSize: 12, marginTop: 3, opacity: .78 } }, h(MathText, { text: String(it.subject) })) : null,
                    (it.minutes || it.quizMinutes || it.advancedQuizMinutes) ? h('div', { style: { fontSize: 12, marginTop: 4, opacity: .82, fontVariantNumeric: 'tabular-nums' } }, '学习 ' + (it.minutes ? it.minutes + ' 分钟' : '未定') + (it.quizMinutes || it.advancedQuizMinutes ? ' · 初测 ' + (it.quizMinutes ? it.quizMinutes + ' 分钟' : '未定') + ' · 进阶 ' + (it.advancedQuizMinutes ? it.advancedQuizMinutes + ' 分钟' : '未定') : '')) : null,
                    it.note ? h('div', { style: { fontSize: 12, marginTop: 4, opacity: .8 } }, h(MathText, { text: String(it.note), inline: false })) : null
                  );
                }) : h('div', { style: { minHeight: 44, borderRadius: 12, border: '1px dashed var(--tch-border2)' } })
              );
            })
          )
        )
      );
    }
    function TimetableBlock(props) {
      if (props.streaming) return h(Pending, { what: '时间表' });
      const parsed = parseJSON(props.code);
      if (parsed.error) return h(SectionMessage, { tone: 'red' }, parsed.error);
      return h(TimetableBody, { raw: parsed.value });
    }

    // ---------- teaching SVG (sanitized) ----------
    function sanitizeSvg(svgText) {
      try {
        const doc = new DOMParser().parseFromString(String(svgText), 'image/svg+xml');
        const root = doc.documentElement;
        if (!root || root.nodeName.toLowerCase() !== 'svg') return { error: '需要完整的 <svg> 图形' };
        root.querySelectorAll('script,foreignObject,iframe,object,embed').forEach((el) => el.remove());
        root.querySelectorAll('*').forEach((el) => {
          for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            const value = attr.value.trim();
            if (name.startsWith('on')) el.removeAttribute(attr.name);
            else if ((name === 'href' || name === 'xlink:href') && /^javascript:/i.test(value)) el.removeAttribute(attr.name);
            else if (name === 'style' && /expression\(|javascript:/i.test(value)) el.removeAttribute(attr.name);
          }
        });
        return { svg: new XMLSerializer().serializeToString(root) };
      } catch (err) {
        return { error: 'SVG 解析失败：' + String(err && err.message ? err.message : err) };
      }
    }
    function TSvgBody(props) {
      const raw = props.raw;
      const source = typeof raw === 'string' ? raw : (raw.svg || raw.markup || '');
      const clean = useMemo(() => sanitizeSvg(source), [source]);
      if (clean.error) return h(SectionMessage, { tone: 'red' }, clean.error);
      return h('div', { className: 'tch-root tch-card' },
        raw && !Array.isArray(raw) && raw.title ? h('div', { className: 'tch-head' }, h('div', { className: 'tch-title' }, h(MathText, { text: String(raw.title) })), Array.isArray(raw.pills) ? h('div', { className: 'tch-row' }, raw.pills.map((p, i) => h(Pill, { key: i, tone: typeof p === 'object' ? p.tone : 'blue' }, typeof p === 'string' ? p : p.text))) : null) : null,
        h('div', { className: 'tch-svg', style: { width: '100%' }, dangerouslySetInnerHTML: { __html: clean.svg } }),
        raw && !Array.isArray(raw) && raw.caption ? h('div', { className: 'tch-muted', style: { marginTop: 8, textAlign: 'center' } }, h(MathText, { text: String(raw.caption) })) : null
      );
    }
    function TSvgBlock(props) {
      if (props.streaming) return h(Pending, { what: '图形' });
      const text = String(props.code || '').trim();
      let raw;
      if (text.startsWith('{')) { const parsed = parseJSON(text); if (parsed.error) return h(SectionMessage, { tone: 'red' }, parsed.error); raw = parsed.value; }
      else raw = text;
      return h(TSvgBody, { raw });
    }

    // ---------- study timer panel ----------
    const TIMER_CSS_VARS = CSS;
    const WHEEL_ROW_H = 36;
    const WHEEL_HOURS = Array.from({ length: 24 }, (_, i) => i);
    const WHEEL_SIXTY = Array.from({ length: 60 }, (_, i) => i);
    function fmtClock(ms, fine) {
      const total = Math.max(0, Math.floor(ms));
      const hh = Math.floor(total / 3600000), mm = Math.floor((total % 3600000) / 60000), ss = Math.floor((total % 60000) / 1000), cs = Math.floor((total % 1000) / 10);
      const base = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
      return fine ? base + '.' + String(cs).padStart(2, '0') : base;
    }
    // ---------- monotonic clock core ----------
    // All display math lives here. The server is the source of truth for state changes
    // (start/pause/reset/config); between changes the UI extrapolates from a local
    // monotonic anchor and never re-anchors just because a background poll returned.
    const StudyClock = (() => {
      const nowPerf = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
      const num = (v, fallback) => { const n = Number(v); return Number.isFinite(n) ? n : fallback; };
      const baseOf = (timer) => Math.max(0, num(timer && timer.baseElapsedMs, num(timer && timer.elapsedMs, 0)));
      function busySig(timer) {
        if (!timer || !timer.excludeAgent) return '';
        const spans = Array.isArray(timer.busySpans) ? timer.busySpans : [];
        return (timer.busyNow ? '1' : '0') + ':' + num(timer.activeBusyStart, -1) + ':' + spans.map((b) => num(b && b.start, 0) + '-' + num(b && b.end, 0)).join(',');
      }
      function keyOf(timer) {
        if (!timer) return '';
        const running = timer.status === 'running' && Boolean(timer.startedAt);
        // 运行中只认启动锚点；旧版宿主不返回 baseElapsedMs 时，轮询里的 elapsedMs 会变，
        // 不能让它参与 key，否则每 750ms 都会重新对齐服务端而抖动。
        const baseKey = running ? (timer.baseElapsedMs != null ? baseOf(timer) : 'est') : baseOf(timer);
        return [timer.status || '', timer.mode || '', timer.startedAt || '', baseKey, num(timer.targetMs, 0), timer.excludeAgent ? '1' : '0', timer.overtime ? '1' : '0', running ? busySig(timer) : ''].join('|');
      }
      function anchorFor(timer, perf) {
        if (!timer) return null;
        const base = baseOf(timer);
        const running = timer.status === 'running' && Boolean(timer.startedAt);
        const serverElapsed = Math.max(base, num(timer.elapsedMs, base));
        return { key: keyOf(timer), status: timer.status, mode: timer.mode, running, targetMs: Math.max(0, num(timer.targetMs, 0)), perf: num(perf, nowPerf()), elapsedMs: running ? serverElapsed : base, excludeAgent: Boolean(timer.excludeAgent), overtime: Boolean(timer.overtime), busyNow: Boolean(timer.busyNow) };
      }
      function sync(prev, timer, perf) {
        if (!timer) return null;
        const key = keyOf(timer);
        if (prev && prev.key === key) return prev;
        return anchorFor(timer, perf);
      }
      function elapsedAt(anchor, perf) {
        if (!anchor) return 0;
        if (!anchor.running) return anchor.elapsedMs;
        if (anchor.excludeAgent && anchor.busyNow) return anchor.elapsedMs;
        return anchor.elapsedMs + Math.max(0, num(perf, nowPerf()) - anchor.perf);
      }
      function remainingAt(anchor, elapsed) { return anchor && anchor.mode === 'countdown' ? Math.max(0, anchor.targetMs - elapsed) : 0; }
      function displayAt(anchor, elapsed) { if (!anchor) return 0; return anchor.mode === 'countdown' ? remainingAt(anchor, elapsed) : elapsed; }
      function overtimeAt(anchor, elapsed) { if (!anchor || anchor.mode !== 'countdown') return 0; return Math.max(0, elapsed - anchor.targetMs); }
      function splitClock(ms, fine) {
        const full = fmtClock(ms, fine !== false);
        const dot = full.indexOf('.');
        return { whole: dot >= 0 ? full.slice(0, dot) : full, cs: dot >= 0 ? full.slice(dot + 1) : '00' };
      }
      return { nowPerf, baseOf, keyOf, anchorFor, sync, elapsedAt, remainingAt, displayAt, overtimeAt, splitClock };
    })();
    function ClockDigits(props) {
      const anchor = props.anchor || null;
      const fine = props.fine !== false;
      const csClass = props.csClassName || 'tch-timer-cs';
      const wholeRef = useRef(null);
      const csRef = useRef(null);
      const read = () => StudyClock.splitClock(StudyClock.displayAt(anchor, StudyClock.elapsedAt(anchor, StudyClock.nowPerf())), fine);
      const initial = read();
      useEffect(() => {
        let raf = 0;
        let lastWhole = '';
        let lastCs = '';
        const paint = () => {
          const parts = read();
          if (parts.whole !== lastWhole && wholeRef.current) { wholeRef.current.textContent = parts.whole; lastWhole = parts.whole; }
          if (fine && parts.cs !== lastCs && csRef.current) { csRef.current.textContent = '.' + parts.cs; lastCs = parts.cs; }
        };
        paint();
        const ticking = Boolean(anchor && anchor.running && !(anchor.excludeAgent && anchor.busyNow));
        if (ticking && typeof requestAnimationFrame === 'function') {
          const loop = () => { paint(); raf = requestAnimationFrame(loop); };
          raf = requestAnimationFrame(loop);
        }
        return () => { if (raf) cancelAnimationFrame(raf); };
      }, [anchor, fine]);
      return h(React.Fragment, null,
        h('span', { ref: wholeRef }, initial.whole),
        fine ? h('span', { ref: csRef, className: csClass }, '.' + initial.cs) : null
      );
    }
    function OvertimeBadge(props) {
      const anchor = props.anchor || null;
      const badgeRef = useRef(null);
      const numRef = useRef(null);
      const read = () => StudyClock.overtimeAt(anchor, StudyClock.elapsedAt(anchor, StudyClock.nowPerf()));
      const initial = read();
      useEffect(() => {
        let raf = 0;
        let last = '';
        const paint = () => {
          const ms = read();
          const text = fmtClock(ms, false);
          if (badgeRef.current) badgeRef.current.style.display = ms > 0 ? 'inline-flex' : 'none';
          if (numRef.current && text !== last) { numRef.current.textContent = text; last = text; }
        };
        paint();
        const ticking = Boolean(anchor && anchor.running && !(anchor.excludeAgent && anchor.busyNow));
        if (ticking && typeof requestAnimationFrame === 'function') {
          const loop = () => { paint(); raf = requestAnimationFrame(loop); };
          raf = requestAnimationFrame(loop);
        }
        return () => { if (raf) cancelAnimationFrame(raf); };
      }, [anchor]);
      return h('span', { ref: badgeRef, className: 'tch-overtime-badge ' + (props.className || ''), style: { display: initial > 0 ? 'inline-flex' : 'none' }, title: '超过原计划时长的部分仍在计时' },
        '已超时', h('span', { className: 'tch-overtime-digits' }, '+', h('span', { ref: numRef }, fmtClock(initial, false)))
      );
    }
    function useStudyAnchor(timer) {
      const anchorRef = useRef(null);
      const key = StudyClock.keyOf(timer);
      return useMemo(() => {
        const next = StudyClock.sync(anchorRef.current, timer, StudyClock.nowPerf());
        anchorRef.current = next;
        return next;
      }, [key]);
    }
    function FocusGrowth(props) {
      const { timer, anchor, running, bloom, finished } = props;
      const target = timer && timer.mode === 'countdown' && Number(timer.targetMs) > 0 ? Number(timer.targetMs) : 25 * 60000;
      const calc = () => { if (!timer) return 0; return Math.max(0, Math.min(1, StudyClock.elapsedAt(anchor, StudyClock.nowPerf()) / target)); };
      const [progress, setProgress] = useState(calc);
      useEffect(() => {
        setProgress(calc());
        if (!running) return undefined;
        const id = setInterval(() => { const next = calc(); setProgress((prev) => Math.abs(next - prev) >= 0.0015 ? next : prev); }, 120);
        return () => clearInterval(id);
      }, [anchor, running, target]);
      const countdown = Boolean(timer && timer.mode === 'countdown');
      const endNow = Boolean(finished) || Boolean(countdown && timer && timer.status !== 'idle' && Number(timer.targetMs) > 0 && StudyClock.elapsedAt(anchor, StudyClock.nowPerf()) >= Number(timer.targetMs) - 20);
      return h(FocusScene, { running, bloom, mode: countdown ? 'countdown' : 'stopwatch', done: endNow, progress });
    }
    function WheelColumn(props) {
      const { values, value, suffix, disabled, onChange } = props;
      const ref = useRef(null);
      const itemRefs = useRef([]);
      const drag = useRef(null);
      const anim = useRef(null);
      const raf = useRef(0);
      const posRef = useRef(value * WHEEL_ROW_H);
      const valueRef = useRef(value);
      const onChangeRef = useRef(onChange);
      const animateRef = useRef(null);
      const paintRef = useRef(null);
      const motionRef = useRef(value);
      const justDragged = useRef(false);
      const [motionValue, setMotionValue] = useState(value);
      valueRef.current = value;
      onChangeRef.current = onChange;
      const maxIndex = values.length - 1;
      const clampPos = (p) => Math.max(0, Math.min(maxIndex * WHEEL_ROW_H, p));
      const paint = (pos) => {
        posRef.current = pos;
        const center = pos / WHEEL_ROW_H;
        const list = itemRefs.current;
        for (let i = 0; i < values.length; i++) {
          const el = list[i]; if (!el) continue;
          const d = i - center; const ad = Math.abs(d);
          const scale = ad < 0.45 ? 1.08 : Math.max(0.6, 1 - Math.min(1, ad / 3.4) * 0.4);
          const angle = Math.max(-60, Math.min(60, d * 24));
          el.style.transform = 'perspective(460px) translate3d(0,' + ((i - center) * WHEEL_ROW_H).toFixed(2) + 'px,0) rotateX(' + (-angle).toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
          el.style.opacity = String(ad < 0.45 ? 1 : Math.max(0.16, 1 - Math.min(1, ad / 2.9) * 0.84));
          el.style.color = ad < 0.45 ? 'var(--tch-text)' : 'var(--tch-text2)';
          el.style.fontWeight = ad < 0.45 ? '750' : '600';
        }
        const idx = Math.max(0, Math.min(maxIndex, Math.round(center)));
        if (idx !== motionRef.current) { motionRef.current = idx; setMotionValue(idx); }
      };
      paintRef.current = paint;
      const stopRaf = () => { if (raf.current) { cancelAnimationFrame(raf.current); raf.current = 0; } };
      const animateTo = (idx, duration) => {
        const target = Math.max(0, Math.min(maxIndex, idx));
        const to = target * WHEEL_ROW_H;
        const from = posRef.current;
        if (Math.abs(to - from) < 0.01) {
          paint(to);
          if (target !== valueRef.current) onChangeRef.current(target);
          return;
        }
        const dur = duration || Math.min(560, 300 + Math.abs(to - from) * 1.9);
        anim.current = { from, to, start: performance.now(), dur };
        const step = (now) => {
          const a = anim.current;
          if (!a) { raf.current = 0; return; }
          const t = Math.min(1, (now - a.start) / a.dur);
          const eased = 1 - Math.pow(1 - t, 3);
          paint(a.from + (a.to - a.from) * eased);
          if (t >= 1) {
            anim.current = null; raf.current = 0;
            paint(a.to);
            const idx2 = Math.round(a.to / WHEEL_ROW_H);
            if (idx2 !== valueRef.current) onChangeRef.current(idx2);
            return;
          }
          raf.current = requestAnimationFrame(step);
        };
        stopRaf();
        raf.current = requestAnimationFrame(step);
      };
      animateRef.current = animateTo;
      useEffect(() => {
        itemRefs.current.length = values.length;
        if (!drag.current && !anim.current) {
          const target = Math.max(0, Math.min(maxIndex, valueRef.current));
          posRef.current = target * WHEEL_ROW_H; motionRef.current = target;
          paintRef.current(posRef.current); setMotionValue(target);
        }
      }, [values.length]);
      useEffect(() => {
        if (drag.current || anim.current) return;
        const target = Math.max(0, Math.min(maxIndex, value));
        if (Math.abs(posRef.current - target * WHEEL_ROW_H) > 0.5 || motionRef.current !== target) {
          posRef.current = target * WHEEL_ROW_H; motionRef.current = target; setMotionValue(target); paintRef.current(posRef.current);
        }
      }, [value, values.length]);
      useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const onWheel = (e) => {
          if (disabled) return;
          e.preventDefault();
          if (drag.current) return;
          const cur = Math.round(posRef.current / WHEEL_ROW_H);
          const dir = e.deltaY > 0 ? 1 : -1;
          const next = Math.max(0, Math.min(values.length - 1, cur + dir));
          if (animateRef.current) animateRef.current(next, 220);
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
      }, [disabled, values.length]);
      useEffect(() => () => { stopRaf(); }, []);
      const onPointerDown = (e) => {
        if (disabled || (e.button !== undefined && e.button !== 0)) return;
        const el = ref.current; if (!el) return;
        stopRaf(); anim.current = null; justDragged.current = false;
        const now = performance.now();
        drag.current = { id: e.pointerId, startY: e.clientY, startTop: posRef.current, pos: posRef.current, lastY: e.clientY, lastT: now, vel: 0, moved: false };
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        try { el.focus({ preventScroll: true }); } catch (err) {}
      };
      const onPointerMove = (e) => {
        const el = ref.current, d = drag.current;
        if (!el || !d || d.id !== e.pointerId) return;
        const now = performance.now();
        const dt = Math.max(1, now - d.lastT);
        const raw = clampPos(d.startTop - (e.clientY - d.startY));
        const inst = (raw - d.pos) / dt;
        d.vel = d.vel * 0.55 + inst * 0.45;
        d.lastT = now; d.pos = raw;
        if (Math.abs(e.clientY - d.startY) > 4) d.moved = true;
        paintRef.current(raw);
      };
      const finishDrag = (e) => {
        const d = drag.current;
        if (!d || (e && e.pointerId !== undefined && d.id !== e.pointerId)) return;
        drag.current = null;
        try { if (ref.current) ref.current.releasePointerCapture(d.id); } catch (err) {}
        if (d.moved) { justDragged.current = true; setTimeout(() => { justDragged.current = false; }, 90); }
        const stale = performance.now() - d.lastT > 90;
        const vel = stale ? 0 : d.vel;
        const projected = clampPos(d.pos + vel * 150);
        const idx = Math.max(0, Math.min(maxIndex, Math.round(projected / WHEEL_ROW_H)));
        if (animateRef.current) animateRef.current(idx, 300 + Math.min(220, Math.abs(idx * WHEEL_ROW_H - d.pos) * 0.9));
      };
      const choose = (idx) => {
        if (disabled || justDragged.current || drag.current) return;
        if (animateRef.current) animateRef.current(idx, 260);
      };
      const liveCenter = posRef.current / WHEEL_ROW_H;
      const items = values.map((v, i) => {
        const d = i - liveCenter; const ad = Math.abs(d);
        const scale = ad < 0.45 ? 1.08 : Math.max(0.6, 1 - Math.min(1, ad / 3.4) * 0.4);
        const angle = Math.max(-60, Math.min(60, d * 24));
        const style = {
          transform: 'perspective(460px) translate3d(0,' + ((i - liveCenter) * WHEEL_ROW_H).toFixed(2) + 'px,0) rotateX(' + (-angle).toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')',
          opacity: ad < 0.45 ? 1 : Math.max(0.16, 1 - Math.min(1, ad / 2.9) * 0.84),
          color: ad < 0.45 ? 'var(--tch-text)' : 'var(--tch-text2)',
          fontWeight: ad < 0.45 ? 750 : 600,
        };
        return h('div', { key: v, ref: (node) => { itemRefs.current[i] = node; }, className: 'tch-wheel-item' + (i === motionValue ? ' on' : ''), role: 'option', 'aria-selected': i === value ? 'true' : 'false', style, onClick: () => choose(i) },
          String(v).padStart(2, '0') + (i === motionValue ? ' ' + suffix : ''));
      });
      return h('div', { className: 'tch-wheel-col' },
        h('div', {
          ref, className: 'tch-wheel', role: 'listbox', 'aria-label': suffix, 'aria-disabled': disabled ? 'true' : 'false', tabIndex: disabled ? -1 : 0,
          onPointerDown, onPointerMove, onPointerUp: finishDrag, onPointerCancel: finishDrag,
          onKeyDown: (e) => {
            if (disabled) return;
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const cur = Math.round(posRef.current / WHEEL_ROW_H);
              choose(Math.max(0, Math.min(maxIndex, cur + (e.key === 'ArrowUp' ? -1 : 1))));
            } else if (e.key === 'Home') { e.preventDefault(); choose(0); }
            else if (e.key === 'End') { e.preventDefault(); choose(maxIndex); }
          }
        }, items)
      );
    }
    function FocusScene(props) {
      const mode = props.mode || 'countdown';
      const done = Boolean(props.done) && mode === 'countdown';
      // Both clocks grow along the same 0..1 progress: stopwatch uses 25 minutes as its
      // full-tree span; a paused or idle tree is frozen where it currently stands.
      const p = Math.max(0, Math.min(1, Number(props.progress) || 0));
      const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
      const ENDS = [0.14, 0.28, 0.43, 0.58, 0.74, 1];
      const frozen = !props.running && !done;
      let stage = done ? 6 : 0;
      if (!done) {
        stage = 0;
        while (stage < 5 && p >= ENDS[stage]) stage++;
        if (mode === 'stopwatch' && p >= 1) stage = 6;
      }
      const stageStart = stage <= 0 ? 0 : ENDS[Math.min(stage - 1, ENDS.length - 1)];
      const stageEnd = stage >= 6 ? 1 : ENDS[stage];
      const localE = stage >= 5 ? 1 : Math.max(0, Math.min(1, (p - stageStart) / Math.max(0.0001, stageEnd - stageStart)));
      const e = done ? 1 : localE;
      const gs = 0.96 + 0.07 * ease(p);
      // 幼苗/小苗在专注界面里下移一点，避免被时钟下方的开始按钮遮住。
      const saplingOffset = stage === 0 ? 58 : (stage === 1 ? 24 : 0);
      const groundY = 456 + saplingOffset;
      const shadowY = 450 + saplingOffset;
      const rootY = 452 + saplingOffset;
      let leafNo = 0;
      const DEG = Math.PI / 180;
      const leaf = (x, y, len, w, rot, tone, delay) => {
        const key = 'lf' + (leafNo++);
        const lg = len * 0.5;
        const d = 'M0 0 C ' + (-lg).toFixed(1) + ' ' + (-len * 0.3).toFixed(1) + ' ' + (-lg * 0.82).toFixed(1) + ' ' + (-len * 0.72).toFixed(1) + ' 0 ' + (-len).toFixed(1) + ' C ' + (lg * 0.82).toFixed(1) + ' ' + (-len * 0.72).toFixed(1) + ' ' + lg.toFixed(1) + ' ' + (-len * 0.3).toFixed(1) + ' 0 0 Z';
        return h('g', { key, transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ')' },
          h('g', { className: 'tch-leaf-pop' + (frozen ? ' frozen' : ''), style: { '--ld': Math.round(delay) + 'ms' } },
            h('path', { className: 'tch-tree-leaf tch-tree-leaf-' + (tone & 3), d }),
            h('path', { className: 'tch-tree-vein', d: 'M0 -2 Q ' + (lg * 0.16).toFixed(1) + ' ' + (-len * 0.52).toFixed(1) + ' 0 ' + (-len + 3).toFixed(1) })
          )
        );
      };
      const rosette = (cx, cy, r, count, seed, baseDelay) => {
        const out = [];
        const off = r * 0.13;
        for (let j = 0; j < count; j++) {
          const a = (j / count) * 360 + ((seed * 53) % 41) - 20 + (j % 2) * 7;
          const len = r * (1.1 + 0.1 * ((((j * 5 + seed) % 5) - 2) / 2));
          const bx = cx + Math.sin(a * DEG) * off;
          const by = cy - Math.cos(a * DEG) * off;
          out.push(leaf(bx, by, len, len * 0.43, a, (j + seed) & 3, baseDelay + j * 13));
        }
        return out;
      };
      let body = [];
      if (stage === 0) {
        const hh = 48 + 12 * e, ll = 44 + 10 * e;
        body = [
          h('path', { key: 'stem', className: 'tch-tree-stem', d: 'M0 0 Q -2 ' + (-hh * 0.5).toFixed(1) + ' 0 ' + (-hh).toFixed(1), strokeWidth: 4.4 }),
          leaf(-1, -hh + 3, ll, ll * 0.41, -58, 1, 0),
          leaf(1, -hh + 3, ll * 1.04, ll * 0.42, 62, 0, 90),
        ];
      } else if (stage === 1) {
        const hh = 74 + 16 * e, ll = 38 + 6 * e;
        body = [
          h('path', { key: 'stem', className: 'tch-tree-stem', d: 'M0 0 Q 2 ' + (-hh * 0.52).toFixed(1) + ' 0 ' + (-hh).toFixed(1), strokeWidth: 4.8 }),
          leaf(-1, -hh * 0.42, ll * 1.06, ll * 0.43, -64, 0, 0),
          leaf(1, -hh * 0.42, ll * 1.06, ll * 0.43, 64, 1, 70),
          leaf(0, -hh + 2, ll, ll * 0.42, -46, 1, 150),
          leaf(0, -hh + 2, ll, ll * 0.42, 46, 0, 225),
        ];
      } else if (stage === 2) {
        const hh = 94 + 22 * e, bl = 46 + 6 * e;
        body.push(h('path', { key: 'stem', className: 'tch-tree-stem', d: 'M0 0 Q 3 ' + (-hh * 0.5).toFixed(1) + ' 0 ' + (-hh).toFixed(1), strokeWidth: 5.6 }));
        const rows = [
          [-hh, 0, 1.05, 1],
          [-hh + 11, -34, 1.0, 0], [-hh + 11, 34, 1.0, 1],
          [-hh * 0.86, -58, 1.07, 1], [-hh * 0.86, 58, 1.07, 2],
          [-hh * 0.72, -77, 1.12, 2], [-hh * 0.72, 77, 1.12, 0],
          [-hh * 0.58, -48, 1.0, 3], [-hh * 0.58, 48, 1.0, 1],
          [-hh * 0.44, -85, 1.1, 1], [-hh * 0.44, 85, 1.1, 2],
          [-hh * 0.3, -66, 0.95, 0], [-hh * 0.3, 66, 0.95, 3],
          [-hh * 0.16, -88, 0.9, 2], [-hh * 0.16, 88, 0.9, 1],
        ];
        rows.forEach((row, i) => { const len = bl * row[2]; body.push(leaf(Math.sin(row[1] * DEG) * 4, row[0], len, len * 0.43, row[1], row[3], i * 28)); });
      } else if (stage === 3) {
        const hh = 134 + 26 * e, bw = 8.5 + 4.5 * e, tw = bw * 0.42, topY = -hh, bend = 3;
        const b = bw / 2, t = tw / 2;
        body.push(h('path', { key: 'trunk', className: 'tch-tree-woodfill', d: 'M' + (-b).toFixed(1) + ' 0 C ' + (-b * 0.55).toFixed(1) + ' ' + (-hh * 0.28).toFixed(1) + ' ' + (bend - t * 0.75).toFixed(1) + ' ' + (-hh * 0.66).toFixed(1) + ' ' + (bend - t).toFixed(1) + ' ' + (-hh).toFixed(1) + ' L ' + (bend + t).toFixed(1) + ' ' + (-hh).toFixed(1) + ' C ' + (bend + t * 0.75).toFixed(1) + ' ' + (-hh * 0.66).toFixed(1) + ' ' + (b * 0.55).toFixed(1) + ' ' + (-hh * 0.28).toFixed(1) + ' ' + b.toFixed(1) + ' 0 Z' }));
        body.push(h('path', { key: 'brL', className: 'tch-tree-wood', d: 'M ' + (bend * 0.4).toFixed(1) + ' ' + (-hh * 0.52).toFixed(1) + ' C -18 ' + (-hh * 0.66).toFixed(1) + ' -28 ' + (-hh * 0.86).toFixed(1) + ' -48 ' + (topY - 16).toFixed(1), strokeWidth: 3.8 }));
        body.push(h('path', { key: 'brR', className: 'tch-tree-wood', d: 'M ' + (bend * 0.45).toFixed(1) + ' ' + (-hh * 0.52).toFixed(1) + ' C 18 ' + (-hh * 0.66).toFixed(1) + ' 28 ' + (-hh * 0.86).toFixed(1) + ' 44 ' + (topY - 14).toFixed(1), strokeWidth: 3.8 }));
        body.push(h('path', { key: 'brM', className: 'tch-tree-wood', d: 'M ' + bend + ' ' + (-hh * 0.72).toFixed(1) + ' C 7 ' + (-hh * 0.86).toFixed(1) + ' 9 ' + (topY - 12).toFixed(1) + ' 10 ' + (topY - 32).toFixed(1), strokeWidth: 3.1 }));
        const cs = [[0, topY - 22, 31, 7, 3], [-36, topY - 8, 27, 6, 5], [38, topY - 10, 28, 6, 7], [-17, topY - 42, 24, 5, 9], [22, topY - 46, 25, 5, 11]];
        cs.forEach((c, i) => { rosette(c[0], c[1], c[2], c[3], c[4], 70 + i * 55).forEach((n) => body.push(n)); });
      } else {
        const big = stage >= 5;
        const hh = big ? 190 + 65 * e : 160 + 45 * e;
        const bw = big ? 24 + 16 * e : 13 + 11 * e;
        const tw = bw * (big ? 0.36 : 0.38), topY = -hh, bend = big ? 4 : 2;
        const b = bw / 2, t = tw / 2;
        body.push(h('path', { key: 'trunk', className: 'tch-tree-woodfill', d: 'M' + (-b).toFixed(1) + ' 0 C ' + (-b * 0.55).toFixed(1) + ' ' + (-hh * 0.28).toFixed(1) + ' ' + (bend - t * 0.75).toFixed(1) + ' ' + (-hh * 0.66).toFixed(1) + ' ' + (bend - t).toFixed(1) + ' ' + (-hh).toFixed(1) + ' L ' + (bend + t).toFixed(1) + ' ' + (-hh).toFixed(1) + ' C ' + (bend + t * 0.75).toFixed(1) + ' ' + (-hh * 0.66).toFixed(1) + ' ' + (b * 0.55).toFixed(1) + ' ' + (-hh * 0.28).toFixed(1) + ' ' + b.toFixed(1) + ' 0 Z' }));
        body.push(h('path', { key: 'rootL', className: 'tch-tree-wood', d: 'M' + (-b * 0.5).toFixed(1) + ' -4 C ' + (-b * 0.9).toFixed(1) + ' -2 ' + (-b * 1.1).toFixed(1) + ' 1 ' + (-b * 1.45).toFixed(1) + ' 4', strokeWidth: Math.max(2.2, bw * 0.11) }));
        body.push(h('path', { key: 'rootR', className: 'tch-tree-wood', d: 'M' + (b * 0.5).toFixed(1) + ' -4 C ' + (b * 0.9).toFixed(1) + ' -2 ' + (b * 1.1).toFixed(1) + ' 1 ' + (b * 1.45).toFixed(1) + ' 4', strokeWidth: Math.max(2.2, bw * 0.11) }));
        const wL = bw * (big ? 0.23 : 0.26), wR = bw * (big ? 0.22 : 0.25), wU = bw * (big ? 0.16 : 0.18);
        const reach = big ? 1 : 0.72;
        body.push(h('path', { key: 'brL', className: 'tch-tree-wood', d: 'M ' + bend * 0.3 + ' ' + (-hh * 0.42).toFixed(1) + ' C ' + (-28 * reach).toFixed(1) + ' ' + (-hh * 0.56).toFixed(1) + ' ' + (-58 * reach).toFixed(1) + ' ' + (-hh * 0.82).toFixed(1) + ' ' + (-88 * reach).toFixed(1) + ' ' + (topY - 28 * reach).toFixed(1), strokeWidth: wL }));
        body.push(h('path', { key: 'brR', className: 'tch-tree-wood', d: 'M ' + bend * 0.32 + ' ' + (-hh * 0.42).toFixed(1) + ' C ' + (28 * reach).toFixed(1) + ' ' + (-hh * 0.56).toFixed(1) + ' ' + (58 * reach).toFixed(1) + ' ' + (-hh * 0.82).toFixed(1) + ' ' + (86 * reach).toFixed(1) + ' ' + (topY - 28 * reach).toFixed(1), strokeWidth: wR }));
        body.push(h('path', { key: 'brUL', className: 'tch-tree-wood', d: 'M ' + bend * 0.55 + ' ' + (-hh * 0.64).toFixed(1) + ' C ' + (-10 * reach).toFixed(1) + ' ' + (-hh * 0.8).toFixed(1) + ' ' + (-34 * reach).toFixed(1) + ' ' + (topY - 34 * reach).toFixed(1) + ' ' + (-52 * reach).toFixed(1) + ' ' + (topY - 64 * reach).toFixed(1), strokeWidth: wU }));
        body.push(h('path', { key: 'brUR', className: 'tch-tree-wood', d: 'M ' + bend * 0.6 + ' ' + (-hh * 0.66).toFixed(1) + ' C ' + (11 * reach).toFixed(1) + ' ' + (-hh * 0.82).toFixed(1) + ' ' + (34 * reach).toFixed(1) + ' ' + (topY - 40 * reach).toFixed(1) + ' ' + (52 * reach).toFixed(1) + ' ' + (topY - 64 * reach).toFixed(1), strokeWidth: wU }));
        if (big) {
          body.push(h('path', { key: 'twL', className: 'tch-tree-wood', d: 'M -66 ' + (topY - 38).toFixed(1) + ' Q -78 ' + (topY - 46).toFixed(1) + ' -86 ' + (topY - 60).toFixed(1), strokeWidth: 3.2 }));
          body.push(h('path', { key: 'twR', className: 'tch-tree-wood', d: 'M 66 ' + (topY - 38).toFixed(1) + ' Q 78 ' + (topY - 46).toFixed(1) + ' 86 ' + (topY - 58).toFixed(1), strokeWidth: 3.2 }));
        }
        const cs = big ? [
          [-90, topY - 24, 48, 8, 31], [88, topY - 24, 49, 8, 32], [0, topY - 86, 52, 9, 33],
          [-52, topY - 60, 46, 7, 34], [54, topY - 62, 47, 7, 35],
          [-28, topY - 110, 42, 7, 36], [32, topY - 112, 43, 7, 37],
          [-74, topY - 58, 38, 6, 38], [76, topY - 56, 38, 6, 39],
          [0, topY - 30, 52, 8, 40], [0, topY - 134, 34, 5, 41],
        ] : [
          [-62, topY - 22, 36, 7, 13], [60, topY - 24, 37, 7, 15], [0, topY - 54, 40, 8, 17],
          [-32, topY - 42, 34, 6, 19], [34, topY - 46, 34, 6, 21],
          [0, topY - 14, 42, 8, 23], [4, topY - 84, 29, 6, 25],
        ];
        cs.forEach((c, i) => { rosette(c[0], c[1], c[2], c[3], c[4], 70 + i * 50).forEach((n) => body.push(n)); });
      }
      const sway = h('g', { className: 'tch-tree-sway' + (frozen ? ' paused' : '') },
        h('g', { transform: 'scale(' + gs.toFixed(4) + ')' }, body)
      );
      const tree = h('g', { key: (frozen ? 'still-' : 'grow-') + stage, className: 'tch-tree-grow' + (frozen ? ' frozen' : '') }, sway);
      const apples = [];
      if (done) {
        const topY = -255;
        const spots = [
          [-70, topY - 4, -30, 120], [72, topY - 8, 26, 0], [-42, topY - 54, -18, 190], [34, topY - 68, 30, 280],
          [-8, topY - 102, -10, 140], [52, topY - 96, 22, 60], [-88, topY - 42, -26, 230], [0, topY - 26, 12, 340],
        ];
        spots.forEach((s, i) => {
          const x = s[0], y = s[1], roll = s[2], delay = s[3] + i * 85;
          const fall = -12 - y;
          const rot = roll >= 0 ? 170 : -170;
          const style = {
            '--fall': fall + 'px', '--fall-up': (fall - 16) + 'px', '--fall-up2': (fall - 5) + 'px',
            '--roll': roll + 'px', '--roll-55': (roll * 0.55).toFixed(1) + 'px', '--roll-78': (roll * 0.78).toFixed(1) + 'px', '--roll-90': (roll * 0.9).toFixed(1) + 'px',
            '--rot': rot + 'deg', '--rot-45': (rot * 0.45) + 'deg', '--rot-70': (rot * 0.7) + 'deg', '--rot-85': (rot * 0.85) + 'deg', '--rot-95': (rot * 0.95).toFixed(0) + 'deg',
            '--delay': delay + 'ms',
          };
          apples.push(h('g', { key: 'ap-' + i, transform: 'translate(' + x + ' ' + y + ')' },
            h('g', { className: 'tch-apple-fall', style },
              h('path', { className: 'tch-apple-body', d: 'M0 -9 C -7 -17 -22 -15 -24 0 C -26 14 -14 28 0 23 C 14 28 26 14 24 0 C 22 -15 7 -17 0 -9 Z' }),
              h('path', { className: 'tch-apple-shine', d: 'M -14 -1 C -18 5 -16 13 -10 17' }),
              h('path', { className: 'tch-apple-stem', d: 'M 0 -9 C 1 -15 3 -19 7 -22' }),
              h('path', { className: 'tch-apple-leaf', d: 'M 6 -19 C 13 -26 21 -24 24 -19 C 17 -14 10 -15 6 -19 Z' })
            )
          ));
        });
      }
      const shadowRx = [44, 58, 74, 90, 112, 140, 140][stage] || 140;
      const motes = [[86, 126, 2.2], [394, 148, 1.8], [118, 352, 2.4], [372, 370, 1.7], [76, 250, 1.5], [414, 272, 2.1], [166, 76, 1.5], [330, 66, 1.9], [180, 404, 1.6], [310, 410, 1.8], [116, 214, 1.4], [366, 122, 1.5]];
      return h('div', { className: 'tch-focus-scene', 'aria-hidden': 'true' },
        h('svg', { viewBox: '0 0 480 520' },
          h('ellipse', { className: 'tch-tree-ground', cx: 240, cy: groundY, rx: 174, ry: 24 }),
          h('ellipse', { className: 'tch-tree-shadow', cx: 240, cy: shadowY, rx: shadowRx, ry: 8 + shadowRx * 0.04, opacity: 0.8 }),
          h('g', { transform: 'translate(240 ' + rootY + ')' }, tree, apples.length ? apples : null),
          motes.map((m, i) => h('circle', { key: 'mo' + i, className: 'tch-focus-mote' + (props.running ? '' : ' paused'), cx: m[0], cy: m[1], r: m[2], style: { '--i': i } }))
        )
      );
    }
    function TchSelect(props) {
      const options = Array.isArray(props.options) ? props.options : [];
      const value = props.value == null ? '' : String(props.value);
      const disabled = Boolean(props.disabled);
      const selectedIdx = Math.max(0, options.findIndex((o) => String(o.value) === value));
      const [open, setOpen] = useState(false);
      const [active, setActive] = useState(selectedIdx);
      const [up, setUp] = useState(false);
      const wrapRef = useRef(null);
      const btnRef = useRef(null);
      const selected = options[selectedIdx] || options[0] || { value: '', label: '' };
      const choose = (idx) => {
        const opt = options[idx];
        setOpen(false);
        if (opt != null && String(opt.value) !== value && typeof props.onChange === 'function') props.onChange(String(opt.value));
        try { btnRef.current && btnRef.current.focus(); } catch {}
      };
      const openMenu = () => {
        if (disabled) return;
        setActive(selectedIdx);
        try {
          const rect = btnRef.current ? btnRef.current.getBoundingClientRect() : null;
          setUp(Boolean(rect && window.innerHeight - rect.bottom < 236 && rect.top > 236));
        } catch {}
        setOpen(true);
      };
      useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
        const onResize = () => setOpen(false);
        document.addEventListener('pointerdown', onDown, true);
        window.addEventListener('resize', onResize);
        return () => { document.removeEventListener('pointerdown', onDown, true); window.removeEventListener('resize', onResize); };
      }, [open]);
      useEffect(() => { if (disabled && open) setOpen(false); }, [disabled, open]);
      const onKeyDown = (e) => {
        if (disabled) return;
        if (e.key === 'Escape') { if (open) { e.preventDefault(); setOpen(false); } return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const step = e.key === 'ArrowDown' ? 1 : -1;
          if (!open) { openMenu(); return; }
          setActive((i) => Math.min(options.length - 1, Math.max(0, i + step)));
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (open) choose(active); else openMenu();
          return;
        }
        if (e.key === 'Home' && open) { e.preventDefault(); setActive(0); }
        if (e.key === 'End' && open) { e.preventDefault(); setActive(options.length - 1); }
      };
      const chevron = h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M3.5 6l4.5 4.5L12.5 6' }));
      const check = h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M3 8.5l3.2 3.2L13 4.8' }));
      return h('div', { ref: wrapRef, className: 'tch-dd', style: props.style },
        h('button', { ref: btnRef, type: 'button', className: 'tch-dd-btn' + (open ? ' open' : ''), disabled, 'aria-haspopup': 'listbox', 'aria-expanded': open ? 'true' : 'false', 'aria-label': props.label || '选择学科', onClick: () => { if (open) setOpen(false); else openMenu(); }, onKeyDown },
          h('span', { className: 'tch-dd-label' }, selected.label),
          chevron
        ),
        open ? h('div', { className: 'tch-dd-menu' + (up ? ' up' : ''), role: 'listbox', 'aria-label': props.label || '选择学科', style: up ? { bottom: 'calc(100% + 6px)' } : { top: 'calc(100% + 6px)' } },
          options.map((o, i) => h('button', { key: String(o.value), type: 'button', role: 'option', 'aria-selected': i === selectedIdx ? 'true' : 'false', className: 'tch-dd-opt' + (i === selectedIdx ? ' selected' : '') + (i === active ? ' active' : ''), onMouseEnter: () => setActive(i), onClick: () => choose(i), tabIndex: -1 },
            h('span', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, o.label),
            i === selectedIdx ? check : null
          ))
        ) : null
      );
    }

    function TimerPanel(props) {
      const useSessions = props && props.useSessions;
      const activePreset = typeof useSessions === 'function' ? useSessions((state) => {
        const byId = state && state.byId;
        if (!byId) return undefined;
        const sessions = Object.values(byId).filter(Boolean);
        const cur = sessions.find((s) => s.retainedBy && (s.retainedBy.mainView ?? 0) > 0);
        if (!cur) return undefined;
        let value = cur.projectionValues && cur.projectionValues.agentPreset;
        if (value === undefined && cur.id && state.projectionsBySession) {
          const row = state.projectionsBySession[cur.id];
          if (row) value = row.values && row.values.agentPreset !== undefined ? row.values.agentPreset : row.agentPreset;
        }
        return typeof value === 'string' ? value : undefined;
      }) : undefined;
      const activeSessionId = typeof useSessions === 'function' ? useSessions((state) => {
        const byId = state && state.byId;
        if (!byId) return undefined;
        const sessions = Object.values(byId).filter(Boolean);
        const cur = sessions.find((s) => s.retainedBy && (s.retainedBy.mainView ?? 0) > 0);
        return cur && cur.id !== undefined && cur.id !== null ? String(cur.id) : undefined;
      }) : undefined;
      const [open, setOpen] = useState(false);
      const [focus, setFocus] = useState(false);
      const [focusPhase, setFocusPhase] = useState(null);
      const focusOrigin = useRef({ x: 0, y: 0 });
      const [bloom, setBloom] = useState(0);
      const [finished, setFinished] = useState(false);
      const [focusDock, setFocusDock] = useState(() => { try { const d = localStorage.getItem('dsh-teaching:timer-dock:v4'); return d === 'left' || d === 'center' || d === 'right' ? d : 'center'; } catch { return 'center'; } });
      const overlayRef = useRef(null);
      const [data, setData] = useState(null);
      const [error, setError] = useState('');
      const [draft, setDraft] = useState({ mode: 'stopwatch', targetMs: 25 * 60000, subjectId: '', excludeAgent: false, overtime: false });
      const stateSigRef = useRef('');
      const seqRef = useRef(0);
      const appliedSeqRef = useRef(0);
      const autoSeenRef = useRef(null);
      const autoInitRef = useRef(false);
      const prevRunningRef = useRef(null);
      const frameRef = useRef(null);
    const releaseTimerRef = useRef(null);
    const cancelShellRelease = () => { if (releaseTimerRef.current) { clearTimeout(releaseTimerRef.current); releaseTimerRef.current = null; } };
    // Keep the shell transition rule alive while the reservation is released, then drop the marker.
    const releaseShell = (frame) => {
      if (!frame) return;
      try { frame.removeAttribute('data-tch-dock'); } catch (e) {}
      cancelShellRelease();
      releaseTimerRef.current = setTimeout(() => {
        releaseTimerRef.current = null;
        try { frame.removeAttribute('data-tch-shell'); frame.removeAttribute('data-tch-dock'); } catch (e) {}
      }, 900);
    };
      const [autoFx, setAutoFx] = useState(0);
      const [dragging, setDragging] = useState(false);
      const [pos, setPos] = useState(() => {
        try { const p = JSON.parse(localStorage.getItem('dsh-teaching:timer-pos:v1') || 'null'); if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return { x: p.x, y: p.y }; } catch {}
        return null;
      });
      const rootRef = useRef(null);
      const posRef = useRef(pos); posRef.current = pos;
      const dragRef = useRef(false);
      const focusRef = useRef(focus); focusRef.current = focus;
      const draftInited = useRef(false);
      const endingRef = useRef(false);
      const overtimeFxRef = useRef(false);
      const postRef = useRef(null);
      const applyDraftRef = useRef(null);
      const commitRef = useRef(null);
      const timer = data && data.timer ? data.timer : null;
      const initialized = Boolean(data && data.initialized);
      const running = Boolean(timer && timer.status === 'running');
      const clockAnchor = useStudyAnchor(timer);
      const ticking = Boolean(clockAnchor && clockAnchor.running && !(clockAnchor.excludeAgent && clockAnchor.busyNow));

      const updateTimer = (t) => { setData((prev) => prev ? { ...prev, timer: t } : prev); };
      const fetchState = useCallback(async () => {
        const seq = ++seqRef.current;
        try {
          const res = await fetch('/dsh-teaching/state', { cache: 'no-store' });
          const json = await res.json();
          if (!res.ok || !json.ok) throw new Error(json.error || 'state failed');
          if (seq < appliedSeqRef.current) return;
          appliedSeqRef.current = seq;
          // Background polls while running only advance elapsedMs/remainingMs. They must
          // not create a new state or reset the clock anchor; otherwise the display
          // wobbles with network latency every poll interval.
          const view = Object.assign({}, json, { now: 0 });
          if (view.timer) view.timer = Object.assign({}, view.timer, { elapsedMs: 0, remainingMs: 0, overtimeMs: 0, expired: false, now: 0 });
          const sig = JSON.stringify(view);
          if (sig !== stateSigRef.current) {
            stateSigRef.current = sig;
            setData(json);
            if (!draftInited.current && json.timer) {
              const t = json.timer;
              setDraft({ mode: t.mode || 'stopwatch', targetMs: Number(t.targetMs) || 25 * 60000, subjectId: t.subjectId || '', excludeAgent: Boolean(t.excludeAgent), overtime: Boolean(t.overtime) });
              draftInited.current = true;
            }
          }
          setError('');
        } catch (err) { if (seq === seqRef.current) setError('连接失败'); }
      }, []);
      useEffect(() => { fetchState(); const id = setInterval(fetchState, 750); return () => clearInterval(id); }, [fetchState]);
      useEffect(() => {
        const onChanged = () => fetchState();
        window.addEventListener('dsh-teaching:settings-changed', onChanged);
        return () => window.removeEventListener('dsh-teaching:settings-changed', onChanged);
      }, [fetchState]);

      useEffect(() => () => { if (commitRef.current) clearTimeout(commitRef.current); }, []);
      useEffect(() => { if (pos) { try { localStorage.setItem('dsh-teaching:timer-pos:v1', JSON.stringify(pos)); } catch {} } }, [pos]);
      useEffect(() => { try { localStorage.setItem('dsh-teaching:timer-dock:v4', focusDock); } catch {} }, [focusDock]);
      useEffect(() => { if (!timer || timer.mode !== 'countdown' || timer.status === 'idle') setFinished(false); }, [timer]);
      useEffect(() => {
        const clamp = () => {
          const p = posRef.current;
          if (!p || focusRef.current) return;
          const el = rootRef.current;
          const w = el ? el.offsetWidth : 318, hgt = el ? el.offsetHeight : 60;
          const nx = Math.min(Math.max(8, p.x), Math.max(8, window.innerWidth - w - 8));
          const ny = Math.min(Math.max(8, p.y), Math.max(8, window.innerHeight - hgt - 8));
          if (nx !== p.x || ny !== p.y) setPos({ x: nx, y: ny });
        };
        window.addEventListener('resize', clamp);
        clamp();
        return () => window.removeEventListener('resize', clamp);
      }, [open, focus]);

      const post = useCallback(async (body) => {
        const seq = ++seqRef.current;
        const res = await fetch('/dsh-teaching/timer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const json = await res.json();
        if (!res.ok || !json.ok) throw new Error(json.error || 'timer failed');
        if (seq >= appliedSeqRef.current) {
          appliedSeqRef.current = seq;
          stateSigRef.current = '';
          updateTimer(json.timer);
        }
        setError('');
        return json.timer;
      }, []);
      postRef.current = post;

      // 走时不再由 TimerPanel 每 32ms setState 重渲染整棵树。ClockDigits/FocusGrowth
      // 各自持有轻量视图；时钟读数用 ref 直接写 textContent，焦点场景最多 8fps 更新。

      useEffect(() => {
        if (!clockAnchor || !clockAnchor.running || clockAnchor.mode !== 'countdown') { endingRef.current = false; overtimeFxRef.current = false; return undefined; }
        if (!clockAnchor.overtime) overtimeFxRef.current = false;
        let timeoutId = 0;
        const arm = () => {
          const left = Math.max(0, clockAnchor.targetMs - StudyClock.elapsedAt(clockAnchor, StudyClock.nowPerf()));
          if (left <= 0) {
            if (clockAnchor.overtime) {
              if (!overtimeFxRef.current) {
                overtimeFxRef.current = true;
                setBloom((b) => b + 1);
                setFinished(true);
              }
              return;
            }
            if (!endingRef.current) {
              endingRef.current = true;
              setBloom((b) => b + 1);
              setFinished(true);
              postRef.current({ action: 'pause' }).catch((err) => {
                endingRef.current = false;
                setError(String(err && err.message ? err.message : err));
                timeoutId = setTimeout(arm, 900);
              });
            }
            return;
          }
          timeoutId = setTimeout(arm, Math.min(60000, Math.ceil(left) + 6));
        };
        arm();
        return () => clearTimeout(timeoutId);
      }, [clockAnchor]);

      const pendingStart = Boolean(timer && timer.pendingStart);
      const lastAutoToken = timer ? timer.lastAutoStartToken : null;
      // 模型排定的倒计时：立刻把滚轮切到它设定的时长并播放滚动动画，等本轮回答结束才真正起跑。
      useEffect(() => {
        if (!timer || !timer.pendingStart) return;
        setDraft({ mode: 'countdown', targetMs: Number(timer.targetMs) || 25 * 60000, subjectId: timer.subjectId || '', excludeAgent: Boolean(timer.excludeAgent), overtime: Boolean(timer.overtime) });
        setOpen(true);
      }, [timer && timer.pendingToken]);
      useEffect(() => {
        if (!timer) return;
        const key = lastAutoToken == null ? null : String(lastAutoToken);
        if (!autoInitRef.current) { autoInitRef.current = true; autoSeenRef.current = key; return undefined; }
        if (!key || key === autoSeenRef.current) return undefined;
        autoSeenRef.current = key;
        setAutoFx(lastAutoToken);
        setBloom((b) => b + 1);
        const id = setTimeout(() => setAutoFx(0), 1300);
        return () => clearTimeout(id);
      }, [lastAutoToken]);

      // 旧宿主没有 lastAutoStartToken：只要从非运行态进入运行态，也播放一次启动动画。
      useEffect(() => {
        if (!timer) return undefined;
        if (prevRunningRef.current === null) { prevRunningRef.current = running; return undefined; }
        const was = prevRunningRef.current;
        prevRunningRef.current = running;
        if (!running || was || lastAutoToken != null) return undefined;
        setAutoFx(Date.now());
        setBloom((b) => b + 1);
        const id = setTimeout(() => setAutoFx(0), 1300);
        return () => clearTimeout(id);
      }, [running, lastAutoToken]);

      const sendConfig = useCallback((next) => postRef.current({ action: 'config', mode: next.mode, targetMs: next.targetMs, subjectId: next.subjectId || null, excludeAgent: Boolean(next.excludeAgent), overtime: Boolean(next.overtime) }).catch((err) => setError(String(err.message || err))), []);
      const pushDraftConfig = useCallback((next) => {
        if (commitRef.current) { clearTimeout(commitRef.current); commitRef.current = null; }
        setDraft(next);
        return sendConfig(next);
      }, [sendConfig]);
      applyDraftRef.current = pushDraftConfig;
      const stageDraft = (next) => {
        setDraft(next);
        if (commitRef.current) clearTimeout(commitRef.current);
        commitRef.current = setTimeout(() => { commitRef.current = null; sendConfig(next); }, 180);
      };

      const hh = Math.floor(draft.targetMs / 3600000), mm = Math.floor((draft.targetMs % 3600000) / 60000), ss = Math.floor((draft.targetMs % 60000) / 1000);
      const setHMS = (nh, nm, ns) => stageDraft({ ...draft, targetMs: nh * 3600000 + nm * 60000 + ns * 1000 });
      const mode = draft.mode;
      const showWheels = pendingStart ? true : (mode === 'countdown' && (!timer || timer.status === 'idle'));
      const subjects = data && Array.isArray(data.subjects) ? data.subjects : [];
      const start = async () => {
        try {
          if (commitRef.current) { clearTimeout(commitRef.current); commitRef.current = null; }
          endingRef.current = false;
          overtimeFxRef.current = false;
          setFinished(false);
          await post({ action: 'config', mode: draft.mode, targetMs: draft.targetMs, subjectId: draft.subjectId || null, excludeAgent: Boolean(draft.excludeAgent), overtime: Boolean(draft.overtime) });
          await post({ action: 'start' });
        } catch (err) { setError(String(err.message || err)); }
      };
      const pause = () => post({ action: 'pause' }).catch((err) => setError(String(err.message || err)));
      const reset = () => { endingRef.current = false; overtimeFxRef.current = false; setFinished(false); post({ action: 'reset' }).catch((err) => setError(String(err.message || err))); };
      const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const enterFocus = () => {
        // Focus can be entered at any time; the tree simply stays a seedling until timing starts.
        if (focus || focusPhase) return;
        const el = rootRef.current;
        const rect = el ? el.getBoundingClientRect() : null;
        const x = rect && rect.width > 0 && rect.height > 0 ? rect.left + rect.width / 2 : window.innerWidth / 2;
        const y = rect && rect.width > 0 && rect.height > 0 ? rect.top + rect.height / 2 : window.innerHeight / 2;
        focusOrigin.current = { x, y };
        if (reducedMotion()) { setFocusPhase(null); setFocus(true); return; }
        const rr = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 36;
        setFocusPhase({ mode: 'in', x, y, r: rr });
      };
      const exitFocus = () => {
        if (!focus && !focusPhase) return;
        if (focusPhase && focusPhase.mode === 'out') return;
        const o = focusOrigin.current || {};
        const x = Number.isFinite(o.x) ? o.x : window.innerWidth / 2;
        const y = Number.isFinite(o.y) ? o.y : window.innerHeight / 2;
        if (reducedMotion()) { setFocus(false); setFocusPhase(null); return; }
        const rr = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 36;
        setFocusPhase({ mode: 'out', x, y, r: rr });
      };
      useLayoutEffect(() => {
        const phase = focusPhase;
        if (!phase) return undefined;
        const ov = overlayRef.current || rootRef.current;
        if (!ov) return undefined;
        // One circular mask only: the focus surface itself is clipped open from the timer
        // card's centre, and clipped shut back to that same point when leaving.
        const x = Number(phase.x) || 0, y = Number(phase.y) || 0, r = Number(phase.r) || 0;
        const tiny = 'circle(0px at ' + x + 'px ' + y + 'px)';
        const full = 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)';
        const finish = () => { setFocus(phase.mode === 'in'); setFocusPhase(null); };
        if (typeof ov.animate !== 'function') { finish(); return undefined; }
        let anim;
        try {
          const frames = phase.mode === 'in'
            ? [{ clipPath: tiny, webkitClipPath: tiny }, { clipPath: full, webkitClipPath: full }]
            : [{ clipPath: full, webkitClipPath: full }, { clipPath: tiny, webkitClipPath: tiny }];
          const easing = phase.mode === 'in' ? 'cubic-bezier(.66,0,.2,1)' : 'cubic-bezier(.4,0,.2,1)';
          anim = ov.animate(frames, { duration: phase.mode === 'in' ? 820 : 760, easing, fill: 'both' });
        } catch (err) { finish(); return undefined; }
        anim.onfinish = finish;
        return () => { try { anim.onfinish = null; anim.cancel(); } catch (e) {} };
      }, [focusPhase]);
      useEffect(() => {
        const vis = data && data.settings ? data.settings.timerVisibility : 'teaching';
        const ov = overlayRef.current || rootRef.current;
        const layer = ov && ov.closest ? ov.closest('[data-shell-overlay]') : null;
        const isTeaching = activePreset === 'teaching';
        const mustRelease = !isTeaching || vis === 'off';
        let frame = layer && layer.parentElement;
        if (!frame && ov) {
          // Fallback for hosts that portal the overlay beside the layer: climb to the
          // grid frame that owns the shell-overlay container.
          let node = ov.parentElement;
          while (node && node !== document.body) {
            if (node.querySelector && node.querySelector(':scope > [data-shell-overlay], [data-shell-overlay]')) { frame = node; break; }
            node = node.parentElement;
          }
        }
        if (!frame) {
          // When visibility flips off the overlay is already unmounted, so the DOM no longer
          // yields the frame. Release the last frame we styled, but keep data-tch-shell
          // until the width transition has finished so the space does not snap back.
          if (mustRelease && frameRef.current) { releaseShell(frameRef.current); frameRef.current = null; }
          return undefined;
        }
        if (frameRef.current && frameRef.current !== frame) {
          cancelShellRelease();
          try { frameRef.current.removeAttribute('data-tch-dock'); frameRef.current.removeAttribute('data-tch-shell'); } catch (e) {}
        }
        frameRef.current = frame;
        // The timer pill may be visible in ordinary sessions when set to "always", but
        // only a teaching session in focused mode may reserve space beside the chat.
        if (mustRelease) { releaseShell(frame); return undefined; }
        cancelShellRelease();
        frame.setAttribute('data-tch-shell', '1');
        const dock = (focus || focusPhase) ? focusDock : '';
        if (dock === 'left' || dock === 'right') frame.setAttribute('data-tch-dock', dock);
        else frame.removeAttribute('data-tch-dock');
        return undefined;
      }, [open, focus, focusPhase, focusDock, activePreset, activeSessionId, data && data.settings && data.settings.timerVisibility]);
      useEffect(() => () => { cancelShellRelease(); const f = frameRef.current; if (f) { try { f.removeAttribute('data-tch-dock'); f.removeAttribute('data-tch-shell'); } catch {} } }, []);

      const beginDrag = (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        const el = rootRef.current;
        if (!el) return;
        const interactive = e.target && e.target.closest ? e.target.closest('button,select,input,textarea,a,label') : null;
        const isFab = e.currentTarget && e.currentTarget.classList && e.currentTarget.classList.contains('tch-timer-fab');
        if (interactive && !isFab) return;
        const rect = el.getBoundingClientRect();
        const startX = e.clientX, startY = e.clientY, baseX = rect.left, baseY = rect.top;
        let moved = false;
        dragRef.current = false;
        const onMove = (ev) => {
          const dx = ev.clientX - startX, dy = ev.clientY - startY;
          if (!moved) {
            if (Math.hypot(dx, dy) < 5) return;
            moved = true; dragRef.current = true; setDragging(true);
            try { if (el.setPointerCapture) el.setPointerCapture(e.pointerId); } catch {}
          }
          const cur = rootRef.current;
          const w = cur ? cur.offsetWidth : 318, hgt = cur ? cur.offsetHeight : 60;
          const nx = Math.min(Math.max(8, baseX + dx), Math.max(8, window.innerWidth - w - 8));
          const ny = Math.min(Math.max(8, baseY + dy), Math.max(8, window.innerHeight - hgt - 8));
          setPos({ x: nx, y: ny });
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          setDragging(false);
          try { if (el.releasePointerCapture) el.releasePointerCapture(e.pointerId); } catch {}
          if (moved) setTimeout(() => { dragRef.current = false; }, 0);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      };

      const visibility = data && data.settings && data.settings.timerVisibility ? data.settings.timerVisibility : 'teaching';
      const visible = visibility === 'always' || (visibility === 'teaching' && activePreset === 'teaching');
      useEffect(() => {
        if (visible) return;
        setFocusPhase(null); setFocus(false);
        const last = frameRef.current;
        if (last) releaseShell(last);
      }, [visible]);
      if (!visible) return null;

      const rootStyle = pos ? { left: pos.x, top: pos.y, right: 'auto' } : undefined;
      const iconPlay = h('svg', { width: 28, height: 28, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' }, h('path', { d: 'M8.2 5.4v13.2c0 .9 1 1.4 1.7.9l9.8-6.6c.7-.5.7-1.5 0-2L9.9 4.5c-.7-.5-1.7 0-1.7.9Z' }));
      const iconPause = h('svg', { width: 28, height: 28, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' }, h('rect', { x: 7, y: 5, width: 3.6, height: 14, rx: 1 }), h('rect', { x: 13.4, y: 5, width: 3.6, height: 14, rx: 1 }));
      const iconReset = h('svg', { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M20 12a8 8 0 1 1-2.34-5.66' }), h('path', { d: 'M20 4.5v4.2h-4.2' }));
      const iconExit = h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M9 4H5a1 1 0 0 0-1 1v4M15 4h4a1 1 0 0 1 1 1v4M9 20H5a1 1 0 0 1-1-1v-4M15 20h4a1 1 0 0 0 1-1v-4' }));
      const iconLeaf = h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M5 19c8 0 14-6 14-14-7 0-14 4-14 11 0 1 0 2 1 3Z' }), h('path', { d: 'M5 19c2-5 6-8 10-10' }));
      const iconX = h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M6 6l12 12M18 6L6 18' }));
      const iconCheck = h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M5 12.5l4.5 4.5L19 7.5' }));
      const iconDots = h('svg', { width: 12, height: 14, viewBox: '0 0 12 14', fill: 'currentColor', 'aria-hidden': 'true' },
        [2, 7, 12].flatMap((y) => [3, 9].map((x) => h('circle', { key: x + '-' + y, cx: x, cy: y, r: 1 }))));
      const focusDisabled = !running && draft.mode === 'countdown' && draft.targetMs <= 0;
      const rootMergedStyle = Object.assign({}, rootStyle || {}, (focus || focusPhase) ? { zIndex: 2147483000 } : {});
      const dockCls = focusDock === 'left' ? ' tch-focus-dock-left' : (focusDock === 'right' ? ' tch-focus-dock-right' : '');
      const countdown = timer && timer.mode === 'countdown';
      const endNow = finished || Boolean(countdown && timer && timer.status !== 'idle' && Number(timer.targetMs) > 0 && StudyClock.elapsedAt(clockAnchor, StudyClock.nowPerf()) >= Number(timer.targetMs) - 20);
      const overtimeMounted = Boolean(countdown && timer && timer.status !== 'idle' && (timer.overtime || timer.expired));
      const overtimeEnd = Boolean(clockAnchor && clockAnchor.overtime && running && countdown);
      // 一个固定满屏的遮罩根节点 + 一个会移动/伸缩的 pane：
      // 居中 ↔ 居右时 pane 的 left/width 与 DSH frame 的 width/margin 同步 0.82s 缓动，
      // 时钟字号、场景尺寸、控件间距也走 CSS transition，不再整块跳位。
      const focusNode = h('div', { ref: overlayRef, className: 'tch-timer-focus' + dockCls, role: 'dialog', 'aria-modal': 'true', 'aria-label': '专注计时' },
        h('div', { className: 'tch-focus-pane' },
          h('div', { className: 'tch-focus-dockbar', role: 'group', 'aria-label': '专注布局' },
            [['left', '居左'], ['center', '居中'], ['right', '居右']].map((d) => h('button', { key: d[0], type: 'button', className: 'tch-focus-dockbtn' + (focusDock === d[0] ? ' on' : ''), 'aria-pressed': focusDock === d[0] ? 'true' : 'false', onClick: () => setFocusDock(d[0]) }, d[1]))
          ),
          h(FocusGrowth, { timer, anchor: clockAnchor, running, bloom, finished }),
          overtimeMounted ? h(OvertimeBadge, { anchor: clockAnchor, className: 'tch-overtime-focus' }) : null,
          h('button', { type: 'button', className: 'tch-focus-exit', onClick: exitFocus, 'aria-label': '退出专注模式' }, iconX, '退出专注'),
          h('div', { className: 'tch-focus-main' },
            h('div', { className: 'tch-focus-eyebrow' },
              h(Pill, { tone: running ? 'green' : (pendingStart ? 'blue' : 'gray') }, running ? '计时中' : (timer && timer.status === 'paused' ? '已暂停' : (pendingStart ? '即将开始' : '准备开始'))),
              timer && timer.subjectName ? h(Pill, { tone: 'blue' }, timer.subjectName) : null,
              !initialized ? h(Pill, { tone: 'gray' }, '学习目录未初始化') : null
            ),
            h('button', { key: 'focus-clock-' + bloom, type: 'button', className: 'tch-focus-clock' + (bloom > 0 && !autoFx ? ' tch-ripple' : '') + (pendingStart ? ' tch-pending-roll' : '') + (autoFx ? ' tch-focus-start' : ''), onClick: () => setBloom((b) => b + 1), title: '轻点时钟', 'aria-label': '时间涟漪' },
              h(ClockDigits, { anchor: clockAnchor, fine: true, csClassName: 'tch-focus-cs' })),
            h('div', { className: 'tch-focus-mode' }, pendingStart ? '倒计时 · 本轮回答结束后开始' : ((timer && timer.mode === 'countdown') ? '倒计时' : '正计时')),
            h('div', { className: 'tch-focus-controls' },
              h('button', { type: 'button', className: 'tch-focus-side', onClick: reset, title: '重置', 'aria-label': '重置计时' }, iconReset),
              h('button', { type: 'button', className: 'tch-focus-play', disabled: focusDisabled, onClick: running ? pause : start, title: running ? '暂停' : '开始', 'aria-label': running ? '暂停' : '开始' }, running ? iconPause : iconPlay),
              h('button', { type: 'button', className: 'tch-focus-side', onClick: exitFocus, title: '返回', 'aria-label': '返回计时卡片' }, iconExit)
            )
          ),
          endNow ? h('div', { className: 'tch-focus-end', role: 'status', 'aria-live': 'polite' }, h('span', { className: 'tch-end-check' }, iconCheck), overtimeEnd ? '计划时间已到 · 超时继续计时中' : '本轮学习结束 · 休息一下') : null
        )
      );

      return h('div', { ref: rootRef, className: 'tch-timer tch-root' + (dragging ? ' dragging' : ''), style: rootMergedStyle },
        (focus || focusPhase) ? focusNode : (!open ? h('button', { type: 'button', className: 'tch-timer-fab', onPointerDown: beginDrag, onClick: () => { if (dragRef.current) return; setOpen(true); }, title: '学习计时器（可拖动）' },
          h('span', { style: { width: 8, height: 8, borderRadius: '50%', background: running ? '#1a9c6b' : 'var(--tch-text3)', display: 'inline-block', boxShadow: running ? '0 0 0 4px rgba(26,156,107,.16)' : 'none', transition: 'background .2s ease, box-shadow .2s ease' } }),
          h('span', { className: 'tch-mono' }, timer ? h(ClockDigits, { anchor: clockAnchor, fine: false }) : '计时器')
        ) : h('div', { className: 'tch-timer-card' + (autoFx ? ' tch-auto-start' : '') + (pendingStart ? ' tch-pending-start' : '') },
          h('div', { className: 'tch-head tch-timer-head', style: { marginBottom: 2 }, onPointerDown: beginDrag },
            h('div', { className: 'tch-timer-grip' }, iconDots, h('div', { style: { fontSize: 14, fontWeight: 750 } }, '学习计时')),
            h('div', { className: 'tch-row' },
              timer && timer.subjectName ? h(Pill, { tone: 'blue' }, timer.subjectName) : null,
              h('button', { type: 'button', className: 'tch-btn ghost', style: { padding: '3px 11px', fontSize: 12, borderRadius: 999 }, onClick: () => setOpen(false), 'aria-label': '收起计时器' }, '收起')
            )
          ),
          !initialized ? h('div', { className: 'tch-row', style: { justifyContent: 'center', margin: '2px 0 4px' } }, h(Pill, { tone: 'gray' }, '学习目录未初始化')) : null,
          pendingStart ? h('div', { className: 'tch-row', style: { justifyContent: 'center', margin: '2px 0 4px' } }, h(Pill, { tone: 'blue' }, '本轮回答结束后自动开始')) : null,
          h('div', { className: 'tch-timer-time' + (showWheels ? ' tch-time-hidden' : ''), style: { color: ticking ? 'var(--tch-accent)' : 'var(--tch-text)' } }, h(ClockDigits, { anchor: clockAnchor, fine: true })),
          h('div', { className: 'tch-seg', style: { marginBottom: 10 } },
            h('button', { type: 'button', className: mode === 'countdown' ? 'on' : '', disabled: running, onClick: () => { const next = { ...draft, mode: 'countdown' }; applyDraftRef.current && applyDraftRef.current(next); } }, '倒计时'),
            h('button', { type: 'button', className: mode === 'stopwatch' ? 'on' : '', disabled: running, onClick: () => { const next = { ...draft, mode: 'stopwatch' }; applyDraftRef.current && applyDraftRef.current(next); } }, '正计时')
          ),
          h('div', { className: 'tch-wheel-clip' + (showWheels ? ' open' : ''), 'aria-hidden': showWheels ? 'false' : 'true' },
            h('div', { className: 'tch-wheel-wrap' + (pendingStart ? ' rolling' : '') },
              h('div', { className: 'tch-wheel-band' }),
              h(WheelColumn, { values: WHEEL_HOURS, value: hh, suffix: '时', disabled: !showWheels || running, onChange: (v) => setHMS(v, mm, ss) }),
              h(WheelColumn, { values: WHEEL_SIXTY, value: mm, suffix: '分', disabled: !showWheels || running, onChange: (v) => setHMS(hh, v, ss) }),
              h(WheelColumn, { values: WHEEL_SIXTY, value: ss, suffix: '秒', disabled: !showWheels || running, onChange: (v) => setHMS(hh, mm, v) })
            )
          ),
          h(TchSelect, { value: draft.subjectId || '', disabled: running, style: { marginBottom: 10 }, label: '选择学科', options: [{ value: '', label: '不指定学科' }].concat(subjects.map((s) => ({ value: s.id, label: s.name + (s.term ? ' · ' + s.term : '') }))), onChange: (val) => { const next = { ...draft, subjectId: val }; applyDraftRef.current && applyDraftRef.current(next); } }),
          h('div', { style: { marginBottom: 12, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 7 } },
            h('label', { className: 'tch-check' },
              h('input', { type: 'checkbox', checked: Boolean(draft.excludeAgent), onChange: (e) => { const next = { ...draft, excludeAgent: e.target.checked }; applyDraftRef.current && applyDraftRef.current(next); } }),
              '不计入 AI 工作用时'
            ),
            draft.mode === 'countdown' && (!timer || !pendingStart) ? h('label', { className: 'tch-check', title: '倒计时归零后不自动暂停，角落实时显示已超时多久；模型也能读到超时时间' },
              h('input', { type: 'checkbox', checked: Boolean(draft.overtime), onChange: (e) => { const next = { ...draft, overtime: e.target.checked }; applyDraftRef.current && applyDraftRef.current(next); } }),
              '归零后继续计时（超时）'
            ) : null
          ),
          h('div', { className: 'tch-row', style: { gap: 10, justifyContent: 'center', flexWrap: 'nowrap' } },
            running
              ? h('button', { type: 'button', className: 'tch-btn primary', onClick: pause, style: { flex: 1, padding: '11px 18px', fontSize: 15 } }, '暂停')
              : h('button', { type: 'button', className: 'tch-btn primary', disabled: mode === 'countdown' && draft.targetMs <= 0, onClick: start, style: { flex: 1, padding: '11px 18px', fontSize: 15 } }, timer && timer.status === 'paused' && draft.mode === timer.mode ? '继续' : '开始'),
            h('button', { type: 'button', className: 'tch-btn ghost', onClick: reset, style: { padding: '11px 18px', fontSize: 15 } }, '重置'),
            h('button', { type: 'button', className: 'tch-timer-focus-btn', onClick: enterFocus, title: '进入专注计时，让树苗成长' }, iconLeaf, '专注')
          ),
          error ? h('div', { style: { marginTop: 8, fontSize: 12, color: '#e5484d', textAlign: 'center' } }, error) : null
        )),
        (!(focus || focusPhase) && overtimeMounted) ? h(OvertimeBadge, { anchor: clockAnchor, className: 'tch-overtime-corner' }) : null
      );
    }

    function TeachingControlPage() {
      const [value, setValue] = useState('teaching');
      const [initialized, setInitialized] = useState(null);
      const [busy, setBusy] = useState(false);
      const [error, setError] = useState('');
      useEffect(() => {
        let alive = true;
        fetch('/dsh-teaching/state', { cache: 'no-store' }).then((r) => r.json()).then((j) => {
          if (!alive || !j || !j.ok) return;
          if (j.settings && j.settings.timerVisibility) setValue(j.settings.timerVisibility);
          setInitialized(Boolean(j.initialized));
        }).catch(() => {});
        return () => { alive = false; };
      }, []);
      const choose = async (next) => {
        if (busy || next === value) return;
        setValue(next); setBusy(true); setError('');
        try {
          const res = await fetch('/dsh-teaching/settings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ timerVisibility: next }) });
          const json = await res.json();
          if (!res.ok || !json.ok) throw new Error(json.error || '保存失败');
          window.dispatchEvent(new Event('dsh-teaching:settings-changed'));
        } catch (err) { setError(String(err && err.message ? err.message : err)); }
        finally { setBusy(false); }
      };
      const opts = [['teaching', '仅学习模式'], ['always', '始终显示'], ['off', '始终隐藏']];
      return h('div', { className: 'tch-root', style: { padding: '4px 0 12px', maxWidth: 560 } },
        h('div', { className: 'tch-row', style: { justifyContent: 'space-between', marginBottom: 8 } },
          h('div', { style: { fontSize: 14, fontWeight: 750 } }, '计时器药丸'),
          initialized === false ? h(Pill, { tone: 'gray' }, '学习目录未初始化') : null
        ),
        h('div', { className: 'tch-seg', role: 'radiogroup', 'aria-label': '计时器药丸显示时机', style: { maxWidth: 420 } },
          opts.map(([v, label]) => h('button', { key: v, type: 'button', role: 'radio', 'aria-checked': value === v ? 'true' : 'false', className: value === v ? 'on' : '', disabled: busy, onClick: () => choose(v) }, label))
        ),
        error ? h('div', { style: { marginTop: 8, fontSize: 12, color: '#e5484d' } }, error) : null
      );
    }


    // ---------- teaching preset badge ----------
    function BookIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', style: { opacity: 0.9, flex: 'none' } },
        h('path', { d: 'M2.5 3.25c1.5-.75 3.2-.75 4.5 0v9c-1.3-.75-3-.75-4.5 0v-9Z' }),
        h('path', { d: 'M13.5 3.25c-1.5-.75-3.2-.75-4.5 0v9c1.3-.75 3-.75 4.5 0v-9Z' }),
        h('path', { d: 'M7 3.5v8.5' })
      );
    }
    function TeachingPresetLabel(props) {
      const { sessionId, useSessions } = props;
      const preset = useSessions((state) => {
        const value = state && state.byId && state.byId[sessionId] && state.byId[sessionId].projectionValues ? state.byId[sessionId].projectionValues.agentPreset : undefined;
        return typeof value === 'string' ? value : undefined;
      });
      if (preset !== 'teaching') return null;
      return h('span', { title: '学习模式：美式教学风格 + 学习目录与计时器', style: { display: 'inline-flex', alignItems: 'center', gap: 4, maxWidth: 180, height: 22, padding: '0 2px 0 0', borderRadius: 'var(--dsw-radius-xs)', background: 'var(--dsw-alias-fill-tsp-secondary)', color: 'var(--dsw-alias-label-tertiary)', fontSize: 12, lineHeight: '22px', whiteSpace: 'nowrap', overflow: 'hidden' } },
        h(BookIcon),
        h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, '学习模式')
      );
    }

    function apply(ctx) {
      const styleEl = document.createElement('style');
      styleEl.setAttribute('data-teaching-preset', '');
      styleEl.textContent = CSS;
      document.head.appendChild(styleEl);
      ctx.effect(() => () => { try { styleEl.remove(); } catch {} }, 'teaching: style');
      const fences = [['quiz', QuizBlock, 110], ['kcard', KCardBlock, 110], ['mindmap', MindMapBlock, 110], ['kgraph', KGraphBlock, 110], ['timetable', TimetableBlock, 110], ['tsvg', TSvgBlock, 110]];
      for (const [key, Component, order] of fences) {
        ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({ name: 'conversation.chat.markdown.fence', key, id: 'teaching:' + key, order }, Component));
      }
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'teaching.timer' }, TimerPanel));
      ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: 'teaching-timer', order: 30, label: () => '学习计时' }, TeachingControlPage));
      ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({ name: 'conversation.session.header.actions', id: 'agent-preset', order: -10, priority: -1 }, TeachingPresetLabel));
      ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({ name: 'conversation.chat.turnTail', id: 'teaching:quiz-autocollapse', inject: (sessionId) => ({ sessionId }) }, QuizTurnTail));
    }

    return { inject: ['slots'], apply, __test: { quizStoreKey, quizContentHash, stableTextHash, imageRoomFor, MAX_Q_IMAGES, MAX_FORM_IMAGES } };
  },
});
