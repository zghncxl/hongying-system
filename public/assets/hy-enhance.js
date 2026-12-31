(function () {
  if (window.__hyDashboardInit) return;
  window.__hyDashboardInit = true;

  var css = [
    'html::-webkit-scrollbar,body::-webkit-scrollbar,main::-webkit-scrollbar{width:6px;height:6px;}',
    'html::-webkit-scrollbar-track,body::-webkit-scrollbar-track,main::-webkit-scrollbar-track{background:transparent!important;}',
    'html::-webkit-scrollbar-thumb,body::-webkit-scrollbar-thumb,main::-webkit-scrollbar-thumb{background:rgba(130,154,190,.28)!important;border-radius:999px!important;border:1px solid transparent!important;background-clip:padding-box!important;}',
    'html::-webkit-scrollbar-thumb:hover,body::-webkit-scrollbar-thumb:hover,main::-webkit-scrollbar-thumb:hover{background:rgba(130,154,190,.45)!important;background-clip:padding-box!important;}',
    'html::-webkit-scrollbar-button,body::-webkit-scrollbar-button,main::-webkit-scrollbar-button{display:none!important;width:0!important;height:0!important;}',
    'html,body,main{scrollbar-width:thin;scrollbar-color:rgba(130,154,190,.28) transparent;}',
    '.hy-page{--hy-gold:#f3bd70;--hy-blue:#5ea0ff;background:radial-gradient(900px 420px at 16% -12%,rgba(255,171,82,.07),transparent 64%),radial-gradient(900px 460px at 88% -12%,rgba(58,128,255,.10),transparent 66%);border-radius:18px;}',
    '.hy-page .rise{position:relative;}',
    '.hy-page .hy-hero{position:relative;padding:4px 0 14px;}',
    '.hy-page .hy-hero::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,rgba(255,255,255,.20),rgba(255,255,255,.03) 72%,transparent);pointer-events:none;}',
    '.hy-page .hy-hero h1{font-size:clamp(27px,2.1vw,33px)!important;letter-spacing:.04em;background:linear-gradient(100deg,#ffffff 20%,#d3e6ff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;}',
    '.hy-page .hy-hero-plain h1{display:flex;align-items:center;gap:10px;}',
    '.hy-page .hy-hero-plain h1::before{content:"";display:block;flex:none;width:4px;height:.92em;border-radius:999px;background:linear-gradient(180deg,#ffd58b 0%,#ff8f3f 100%);box-shadow:0 0 14px rgba(255,163,73,.46);}',
    '.hy-page .hy-hero h1 + p, .hy-page .hy-hero > p, .hy-page .hy-hero > div:first-child p{letter-spacing:.05em;color:rgba(143,165,198,.82)!important;font-size:12px!important;line-height:1.7;}',
    '.hy-page .hy-hero span[aria-hidden="true"][class*="w-1"]{background:linear-gradient(180deg,#ffd58b 0%,#ff8f3f 100%)!important;box-shadow:0 0 16px rgba(255,163,73,.46);}',
    '.hy-page .hy-hero button, .hy-page .hy-hero a[data-slot="button"]{border-radius:10px!important;min-height:40px!important;padding:0 18px!important;font-size:13px!important;transition:transform .2s ease,box-shadow .2s ease,background .2s ease,border-color .2s ease;}',
    '.hy-page .hy-hero button:not(.bg-primary):not(.bg-destructive), .hy-page .hy-hero a[data-slot="button"]:not(.bg-primary):not(.bg-destructive){background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.13)!important;color:#dbe7fb!important;}',
    '.hy-page .hy-hero button:not(.bg-primary):not(.bg-destructive):hover, .hy-page .hy-hero a[data-slot="button"]:not(.bg-primary):not(.bg-destructive):hover{background:rgba(255,255,255,.07)!important;border-color:rgba(255,255,255,.22)!important;}',
    '.hy-page .hy-hero button.bg-primary, .hy-page .hy-hero a[data-slot="button"].bg-primary{background:linear-gradient(135deg,#ff743b 0%,#e7432e 100%)!important;border-color:transparent!important;color:#fff!important;box-shadow:0 10px 26px rgba(231,67,46,.30),inset 0 1px 0 rgba(255,255,255,.25)!important;}',
    '.hy-page .hy-hero button:hover, .hy-page .hy-hero a[data-slot="button"]:hover{transform:translateY(-1px);}',
    '.hy-page .hy-note{display:none!important;}',
    '.hy-page .hy-card{position:relative;border-radius:16px!important;border:1px solid rgba(155,181,224,.14)!important;background:linear-gradient(160deg,rgba(19,29,47,.94) 0%,rgba(12,20,34,.96) 100%)!important;box-shadow:0 20px 60px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.045)!important;transition:border-color .25s ease,box-shadow .25s ease,transform .25s ease;}',
    '.hy-page .hy-card::before{content:"";position:absolute;inset:0 0 auto 0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.42),transparent);opacity:.55;pointer-events:none;}',
    '.hy-page .hy-card:hover{border-color:rgba(160,194,243,.26)!important;box-shadow:0 26px 70px rgba(0,0,0,.31),inset 0 1px 0 rgba(255,255,255,.06)!important;}',
    '.hy-page section h2{color:#f2f6ff;letter-spacing:.02em;}',
    '.hy-page section h2 ~ span{color:rgba(243,189,112,.62)!important;letter-spacing:.16em!important;font-size:10px!important;}',
    '.hy-page section span[aria-hidden="true"][class*="h-4"][class*="w-1"]{background:linear-gradient(180deg,#ffd58b 0%,#ff8f3f 100%)!important;box-shadow:0 0 12px rgba(255,163,73,.42);border-radius:2px;}',
    '.hy-page .hy-subcard{background:rgba(255,255,255,.025)!important;border-color:rgba(255,255,255,.07)!important;transition:background .2s ease,border-color .2s ease;}',
    '.hy-page .hy-subcard:hover{background:rgba(255,255,255,.04)!important;border-color:rgba(255,255,255,.12)!important;}',
    '.hy-page .hy-region .hy-subcard{border-radius:10px!important;padding:10px 12px!important;}',
    '.hy-page .hy-region .hy-subcard .tnum{letter-spacing:-.01em;}',
    '.hy-page .hy-kpi{padding:18px 20px!important;}',
    '.hy-page .hy-kpi::after{content:"";position:absolute;right:-56px;top:-76px;width:170px;height:170px;border-radius:50%;background:radial-gradient(circle,rgba(255,178,84,.15),transparent 68%);pointer-events:none;}',
    '.hy-page .hy-kpi-avg::after{background:radial-gradient(circle,rgba(90,152,255,.18),transparent 68%);}',
    '.hy-page .hy-kpi-alert::after{background:radial-gradient(circle,rgba(255,90,90,.14),transparent 68%);}',
    '.hy-page .hy-kpi .hy-big{font-size:42px!important;font-weight:700!important;line-height:1!important;letter-spacing:-.035em;}',
    '.hy-page .hy-kpi-total .hy-big{font-size:52px!important;background:linear-gradient(135deg,#ffe7b3 0%,#ffb35c 100%);-webkit-background-clip:text;background-clip:text;color:transparent!important;filter:drop-shadow(0 4px 18px rgba(255,166,74,.18));}',
    '.hy-page .hy-kpi-avg .hy-big{background:linear-gradient(135deg,#ffffff 0%,#bcd8ff 100%);-webkit-background-clip:text;background-clip:text;color:transparent!important;}',
    '.hy-page .hy-kpi > div:first-child span:last-child{color:rgba(243,189,112,.74)!important;letter-spacing:.15em!important;font-size:10px!important;}',
    '.hy-page .hy-kpi > div:nth-child(3){color:rgba(148,166,193,.88)!important;}',
    '.hy-page .hy-status > p{display:none!important;}',
    '.hy-page .hy-status-inner{padding:16px!important;border-radius:12px!important;background:rgba(255,255,255,.025)!important;border-color:rgba(255,255,255,.07)!important;}',
    '.hy-page .hy-status-inner p{display:none!important;}',
    '.hy-page .hy-status-inner p.hy-status-caption{display:block!important;margin-top:4px!important;font-size:11px!important;line-height:1.5;color:rgba(147,166,195,.78)!important;}',
    '.hy-page .hy-status-inner .tnum[class*="text-[32px]"]{font-size:40px!important;letter-spacing:-.03em;text-shadow:0 0 22px rgba(76,210,138,.22);}',
    '.hy-page .hy-status [class*="bg-primary/10"]{border-radius:999px!important;padding:3px 9px!important;}',
    '.hy-page .hy-position [class*="bg-muted"]{background:rgba(255,255,255,.06)!important;height:7px!important;border-radius:999px;}',
    '.hy-page .hy-position [class*="bg-primary"]{background:linear-gradient(90deg,#3b7cff 0%,#67d6ff 100%)!important;box-shadow:0 0 12px rgba(70,150,255,.32);}',
    '.hy-page .hy-position .tnum{letter-spacing:-.01em;}',
    '.hy-page .hy-warning .hy-subcard{background:rgba(255,255,255,.02)!important;}',
    '.hy-page .hy-recent [class*="divide-y"] > div{transition:background .18s ease;}',
    '.hy-page .hy-recent [class*="divide-y"] > div:hover{background:rgba(255,255,255,.035);}',
    '.hy-page a[class*="text-primary"]{color:#8fb7ff!important;}',
    '.hy-page a[class*="text-primary"]:hover{background:rgba(96,147,255,.12)!important;}',
    '.hy-page input:not([type=checkbox]):not([type=radio]):not([type=file]), .hy-page select, .hy-page textarea{border-radius:10px!important;background-color:rgba(255,255,255,.035)!important;border-color:rgba(255,255,255,.10)!important;color:#dfe8f8!important;box-shadow:none!important;}',
    '.hy-page input:not([type=checkbox]):not([type=radio]):focus, .hy-page select:focus, .hy-page textarea:focus{border-color:rgba(96,155,255,.65)!important;box-shadow:0 0 0 3px rgba(70,130,255,.12)!important;outline:none!important;}',
    '.hy-page input::placeholder, .hy-page textarea::placeholder{color:rgba(144,163,193,.65)!important;}',
    '.hy-page table thead tr{background:rgba(255,255,255,.03)!important;}',
    '.hy-page table thead th{color:#9fb1cc!important;font-weight:600!important;letter-spacing:.02em;border-color:rgba(255,255,255,.07)!important;}',
    '.hy-page table tbody tr{border-color:rgba(255,255,255,.055)!important;}',
    '.hy-page table tbody tr:hover{background:rgba(255,255,255,.03)!important;}',
    '.hy-page table tbody td{border-color:rgba(255,255,255,.055)!important;}',
    '.hy-page .hy-card.hy-kpi{overflow:hidden;}',
    '.hy-page .personnel-photo-frame.hy-photo-square{aspect-ratio:1 / 1!important;border-radius:12px!important;}',
    '.hy-page .personnel-photo-frame.hy-photo-square img{width:100%!important;height:100%!important;object-fit:cover!important;}',
    '.hy-page.hy-login{background:radial-gradient(700px 400px at 50% 18%,rgba(255,150,70,.08),transparent 65%),radial-gradient(900px 500px at 90% 0%,rgba(58,128,255,.10),transparent 65%),#070d17!important;}',
    '.hy-login-card{box-shadow:0 30px 80px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.045)!important;border-color:rgba(155,181,224,.18)!important;}',
    '.hy-login button.hy-login-submit{background:linear-gradient(135deg,#ff743b 0%,#e7432e 100%)!important;color:#fff!important;border:0!important;border-radius:10px!important;box-shadow:0 10px 26px rgba(231,67,46,.30),inset 0 1px 0 rgba(255,255,255,.25)!important;}',
    '.hy-page .hy-pager ul{gap:12px!important;}',
    '.hy-page .hy-pager li{list-style:none;}',
    '.hy-page .hy-pager-footer{display:grid!important;grid-template-columns:1fr auto 1fr!important;align-items:center!important;column-gap:0!important;row-gap:0!important;}',
    '.hy-page .hy-pager-footer > span{grid-column:1;justify-self:start;}',
    '.hy-page .hy-pager-footer > nav{grid-column:2;justify-self:center;margin:0 auto!important;}',
    '.hy-page .hy-pager-btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-width:78px;height:36px!important;min-height:36px!important;padding:0 18px!important;border-radius:8px!important;border:1px solid rgba(255,255,255,.11)!important;background:rgba(20,30,47,.72)!important;color:#b8c7de!important;font-size:13px!important;font-weight:500!important;line-height:1!important;box-shadow:0 1px 0 rgba(255,255,255,.03) inset!important;transition:background .18s ease,border-color .18s ease,color .18s ease;}',
    '.hy-page .hy-pager-btn:hover:not(.hy-pager-disabled){background:rgba(255,255,255,.07)!important;border-color:rgba(255,255,255,.22)!important;color:#fff!important;}',
    '.hy-page .hy-pager-btn.hy-pager-disabled{opacity:.38!important;cursor:default!important;pointer-events:none!important;}',
    '.hy-page .hy-pager-index{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-width:54px;width:auto!important;height:36px!important;min-height:36px!important;padding:0 8px!important;border:0!important;background:transparent!important;color:#d7e2f3!important;font-size:13px!important;font-weight:500!important;line-height:1!important;letter-spacing:.05em;box-shadow:none!important;pointer-events:none!important;}',
    '.hy-page .hy-pager-extra{display:none!important;}',
    '.hy-page .hy-pager-info{font-size:12px!important;line-height:1.5!important;color:rgba(143,165,198,.82)!important;}',
    '@media (max-width:639px){.hy-page .hy-pager-footer{grid-template-columns:1fr!important;justify-items:center;row-gap:12px!important;}.hy-page .hy-pager-footer > span,.hy-page .hy-pager-footer > nav{grid-column:1;justify-self:center;}}',
    '.hy-page{scrollbar-width:thin;scrollbar-color:rgba(130,154,190,.28) transparent;}',
    '.hy-page::-webkit-scrollbar{width:8px;height:8px;}',
    '.hy-page::-webkit-scrollbar-track{background:transparent;}',
    '.hy-page::-webkit-scrollbar-thumb{background:rgba(130,154,190,.26);border-radius:999px;border:1px solid transparent;background-clip:padding-box;}',
    '.hy-page::-webkit-scrollbar-thumb:hover{background:rgba(130,154,190,.42);background-clip:padding-box;}',
    '.hy-page::-webkit-scrollbar-button{display:none;width:0;height:0;}',
    '.hy-side{background:radial-gradient(220px 220px at 8% 0%,rgba(255,173,82,.07),transparent 70%),radial-gradient(260px 300px at 100% 100%,rgba(54,121,255,.09),transparent 70%),linear-gradient(180deg,#0c1525 0%,#080f1a 100%)!important;border-right-color:rgba(140,165,200,.12)!important;box-shadow:8px 0 30px rgba(0,0,0,.18);color-scheme:dark;}',
    '.hy-side .hy-side-brand{border-bottom-color:rgba(255,255,255,.07)!important;background:rgba(255,255,255,.012);}',
    '.hy-side .hy-side-brand img{filter:drop-shadow(0 4px 12px rgba(0,0,0,.35));}',
    'img[src*="brand-logo"]{border-radius:50%!important;overflow:hidden!important;background:transparent!important;border:0!important;box-shadow:none!important;object-fit:cover!important;}',
    '.hy-side .hy-side-brand > div > div > div:last-child{letter-spacing:.09em!important;color:rgba(243,189,112,.78)!important;}',
    '.hy-readiness-center{margin-left:auto!important;margin-right:auto!important;}',
    '@media (max-width:640px){.filter-scroll{flex-wrap:wrap!important;overflow-x:visible!important;row-gap:8px!important;}.filter-scroll > *{flex:1 1 calc(50% - 4px)!important;width:auto!important;min-width:0!important;max-width:100%!important;}.filter-scroll button{width:100%!important;}}',
    '@media (max-width:640px){main [role="tablist"]{height:40px!important;padding:3px!important;}main [role="tablist"] > [role="tab"]{height:100%!important;min-height:0!important;box-shadow:none!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div{display:grid!important;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"head actions" "details details";align-items:center!important;row-gap:3px!important;column-gap:6px!important;padding:8px 10px!important;border-radius:8px!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div:first-child{grid-area:head;align-items:center!important;min-width:0;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div:first-child > .min-w-0{display:flex!important;align-items:center!important;flex-wrap:wrap!important;gap:4px 6px!important;min-width:0;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div:first-child .text-\\[15px\\]{font-size:13px!important;line-height:1.2!important;white-space:nowrap;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div:first-child .mt-0\\.5{margin-top:0!important;font-size:11px!important;line-height:1.2!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div:first-child > .hy-dispatch-status{flex:none!important;font-size:11px!important;padding:2px 7px!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-2{grid-area:details;display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:2px 7px!important;margin-top:0!important;font-size:11px!important;line-height:1.3!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-2 > div{display:inline-flex!important;align-items:center!important;gap:2px!important;margin:0!important;font-size:11px!important;line-height:1.3!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-2 > div > span:first-child{display:none!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-2 button{min-height:0!important;height:auto!important;padding:0 2px!important;margin:0!important;font-size:11px!important;line-height:1.2!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-2 button svg{width:12px!important;height:12px!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-3{grid-area:actions;margin-top:0!important;align-self:center!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-3 > div{justify-content:flex-end!important;gap:4px!important;flex-wrap:nowrap!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-3 button{min-height:26px!important;height:26px!important;padding:0 8px!important;font-size:11px!important;border-radius:6px!important;}}',
    '@media (max-width:640px){.hy-dispatch-mobile-list > div > div.mt-3 button svg{width:12px!important;height:12px!important;}}',
    '.hy-readiness-center.hy-readiness-inner-center > div{justify-content:center!important;}',
    '.hy-readiness-center.hy-readiness-inner-center > div > .min-w-0.flex-1{flex:0 1 auto!important;text-align:center!important;}',
    '.hy-readiness-center.hy-readiness-inner-center .hy-readiness-dot{display:inline-block!important;vertical-align:middle!important;margin-right:7px!important;}',
    '.hy-rank-list{max-height:420px;}',
    '.hy-rank-col{display:flex;flex-direction:column;gap:12px;min-height:0;}',
    '@media (min-width:1024px){.hy-rank-col{contain:size;align-self:stretch;}.hy-rank-card{align-self:stretch;min-height:0;}.hy-rank-list{max-height:none!important;}}',
    '.hy-combat-hero{position:relative;overflow:hidden;background:linear-gradient(135deg,rgba(24,45,74,.92),rgba(10,19,34,.97))!important;border-color:rgba(96,140,220,.22)!important;}',
    '.hy-combat-hero::before{content:\'\';position:absolute;left:0;top:0;bottom:0;width:3px;background:linear-gradient(180deg,rgba(255,194,107,.9),rgba(255,194,107,.12));}',
    '.hy-combat-hero > div{padding:20px 24px!important;}',
    '.hy-combat-hero .hy-hero-top{gap:16px!important;}',
    '@media (min-width:768px){.hy-combat-hero .hy-hero-top{align-items:center!important;justify-content:space-between!important;}}',
    '.hy-combat-hero .hy-hero-left{min-width:0;flex:1;}',
    '.hy-combat-hero .hy-hero-name{font-size:26px!important;line-height:1.2!important;letter-spacing:.01em;}',
    '.hy-combat-hero .hy-hero-meta{gap:8px!important;margin-top:10px!important;}',
    '.hy-combat-hero .hy-hero-region{font-size:14px!important;color:#a7b9d2!important;}',
    '.hy-combat-hero .hy-hero-rank{border-radius:999px!important;background:rgba(72,127,255,.12)!important;border-color:rgba(102,156,255,.3)!important;color:#bcd6ff!important;font-size:12px!important;padding:5px 10px!important;}',
    '.hy-combat-hero .hy-hero-rank .tnum{color:#e3efff!important;}',
    '.hy-combat-hero .hy-hero-right{gap:10px!important;align-items:center!important;}',
    '.hy-combat-hero .hy-hero-score{display:flex!important;align-items:baseline!important;gap:8px!important;padding:0!important;border:0!important;background:transparent!important;}',
    '.hy-combat-hero .hy-hero-score span:first-child{font-size:14px!important;color:#9db0c9!important;font-weight:500!important;order:2;}',
    '.hy-combat-hero .hy-hero-score span:last-child{font-size:42px!important;line-height:1!important;font-weight:750!important;color:#34d399!important;letter-spacing:-.02em;order:1;text-shadow:0 0 22px rgba(52,211,153,.25);}',
    '.hy-combat-hero.hy-grade-good .hy-hero-score span:last-child{color:#60a5fa!important;text-shadow:0 0 22px rgba(96,165,250,.25);}',
    '.hy-combat-hero.hy-grade-normal .hy-hero-score span:last-child{color:#fbbf24!important;text-shadow:0 0 22px rgba(251,191,36,.22);}',
    '.hy-combat-hero .hy-hero-grade{border-radius:999px!important;padding:5px 12px!important;font-size:13px!important;line-height:1.1!important;}',
    '.hy-combat-hero .hy-hero-std{border-radius:999px!important;}',
    '.hy-profile-five-hidden{display:none!important;}',
    '.hy-profile-info-title{gap:10px!important;}',
    '.hy-profile-radar-link{display:inline-flex;align-items:center;gap:6px;flex:none;margin-left:auto;padding:6px 12px;border-radius:999px;border:1px solid rgba(102,156,255,.28);background:linear-gradient(135deg,rgba(72,127,255,.16),rgba(72,127,255,.06));color:#bcd7ff!important;font-size:13px;font-weight:500;line-height:1;text-decoration:none;transition:background .18s,border-color .18s,color .18s;}',
    '.hy-profile-radar-link:hover{background:rgba(72,127,255,.24);border-color:rgba(102,156,255,.46);color:#fff!important;}',
    '.hy-profile-radar-link svg{width:14px;height:14px;}',
    '.hy-profile-radar-pane{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px 0;}',
    '.hy-profile-radar-title{margin:0 0 4px;text-align:center;font-size:16px;font-weight:600;letter-spacing:.08em;color:#e8f1ff;}',
    '.hy-profile-radar-title::after{content:\'\';display:block;width:46px;height:2px;margin:8px auto 0;border-radius:999px;background:linear-gradient(90deg,rgba(102,156,255,0),#6ba2ff,rgba(102,156,255,0));}',
    '.hy-profile-info-grid{gap:16px 24px!important;}',
    '@media (min-width:1100px){.hy-profile-info-split .hy-profile-info-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;column-gap:28px!important;row-gap:18px!important;}}',
    '.hy-profile-radar-pane .echarts-for-react{width:100%!important;}',
    '.hy-profile-radar-pane .hy-radar-compare,.hy-profile-radar-pane .hy-radar-compare-note{display:none!important;}',
    '.hy-profile-status{font-size:13px!important;padding:4px 10px!important;gap:6px!important;}',
    '.hy-profile-scope{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:13px;line-height:1;font-weight:500;white-space:nowrap;}',
    '.hy-profile-scope svg{width:13px;height:13px;flex:none;}',
    '.hy-profile-scope.inside{color:#7fb8ff;background:rgba(79,156,255,.12);border:1px solid rgba(79,156,255,.3);}',
    '.hy-profile-scope.outside{color:#ffa2a2;background:rgba(255,110,110,.12);border:1px solid rgba(255,110,110,.3);}',
    '.hy-scope-outside{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;border:1px solid rgba(255,110,110,.3)!important;background:rgba(255,110,110,.12)!important;color:#ffa2a2!important;font-size:11px!important;line-height:1.2!important;font-weight:500;white-space:nowrap;}',
    '.hy-scope-outside svg{width:12px;height:12px;flex:none;}',
    '.hy-scope-inside{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;border:1px solid rgba(79,156,255,.3)!important;background:rgba(79,156,255,.12)!important;color:#7fb8ff!important;font-size:11px!important;line-height:1.2!important;font-weight:500;white-space:nowrap;}',
    '.hy-scope-inside svg{width:12px;height:12px;flex:none;}',
    '@media (min-width:1100px){.hy-profile-info-split{display:grid!important;grid-template-columns:minmax(0,1fr) 360px!important;column-gap:40px!important;align-items:center!important;}}',
    '.hy-side .hy-side-ready{background:linear-gradient(150deg,rgba(255,255,255,.055),rgba(255,255,255,.02))!important;border-color:rgba(255,255,255,.10)!important;border-radius:12px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 12px 28px rgba(0,0,0,.16)!important;}',
    '.hy-side .hy-side-ready button{border-radius:8px!important;border:1px solid rgba(255,255,255,.12)!important;background:rgba(255,255,255,.04)!important;color:#c8d5e9!important;}',
    '.hy-side .hy-side-ready button:hover{background:rgba(255,255,255,.08)!important;color:#fff!important;}',
    '.hy-side .hy-side-nav{scrollbar-width:thin;scrollbar-color:rgba(130,154,190,.30) transparent;scrollbar-gutter:stable;}',
    '.hy-side .hy-side-nav::-webkit-scrollbar{width:6px;height:6px;}',
    '.hy-side .hy-side-nav::-webkit-scrollbar-track{background:transparent;}',
    '.hy-side .hy-side-nav::-webkit-scrollbar-thumb{background:rgba(130,154,190,.26);border-radius:999px;border:1px solid transparent;background-clip:padding-box;}',
    '.hy-side .hy-side-nav::-webkit-scrollbar-thumb:hover{background:rgba(130,154,190,.42);background-clip:padding-box;}',
    '.hy-side .hy-side-nav::-webkit-scrollbar-button{display:none;width:0;height:0;}',
    '.hy-side .hy-side-nav > div > div:first-child{color:rgba(243,189,112,.52)!important;letter-spacing:.14em!important;font-size:10px!important;padding-left:14px!important;padding-bottom:6px!important;}',
    '.hy-side .hy-side-nav a{min-height:42px!important;border-radius:10px!important;padding:0 14px!important;font-size:14px!important;letter-spacing:.01em;color:rgba(176,192,218,.78)!important;transition:background .18s ease,color .18s ease,border-color .18s ease,box-shadow .18s ease;}',
    '.hy-side .hy-side-nav a:hover{background:rgba(255,255,255,.045)!important;border-color:rgba(255,255,255,.08)!important;color:#f0f6ff!important;}',
    '.hy-side .hy-side-nav a svg{width:18px!important;height:18px!important;opacity:.82;}',
    '.hy-side .hy-side-nav a.active{background:linear-gradient(90deg,rgba(72,127,255,.22) 0%,rgba(72,127,255,.05) 100%)!important;border-color:rgba(102,156,255,.30)!important;color:#b6d1ff!important;font-weight:600!important;box-shadow:0 6px 18px rgba(24,70,150,.16),inset 0 1px 0 rgba(255,255,255,.06);}',
    '.hy-side .hy-side-nav a.active svg{opacity:1;filter:drop-shadow(0 0 8px rgba(105,160,255,.4));}',
    '.hy-side .hy-side-nav a.active > span.absolute{background:linear-gradient(180deg,#ffd58a 0%,#ff8f3f 100%)!important;width:3px!important;height:22px!important;box-shadow:0 0 12px rgba(255,163,73,.55);}',
    '.hy-side .hy-side-nav a.active:hover{color:#d6e5ff!important;}',
    'nav[aria-label="队员端导航"]{background:linear-gradient(180deg,rgba(12,21,37,.96),rgba(10,17,31,.86))!important;border-bottom-color:rgba(140,165,200,.12)!important;box-shadow:0 10px 30px rgba(0,0,0,.15);}',
    'nav[aria-label="队员端导航"] > div{gap:8px!important;padding-top:4px!important;padding-bottom:4px!important;justify-content:center!important;max-width:none!important;width:100%!important;}',
    'nav[aria-label="队员端导航"] a{position:relative!important;min-height:36px!important;margin-bottom:0!important;border:1px solid rgba(255,255,255,.08)!important;border-radius:10px!important;padding:0 14px!important;font-size:14px!important;letter-spacing:.01em;color:rgba(176,192,218,.78)!important;background:rgba(255,255,255,.025)!important;transition:background .18s ease,color .18s ease,border-color .18s ease,box-shadow .18s ease;}',
    'nav[aria-label="队员端导航"] a:hover{background:rgba(255,255,255,.055)!important;border-color:rgba(255,255,255,.13)!important;color:#f0f6ff!important;}',
    'nav[aria-label="队员端导航"] a svg{width:18px!important;height:18px!important;opacity:.82;}',
    'nav[aria-label="队员端导航"] a[aria-current="page"]{background:linear-gradient(90deg,rgba(72,127,255,.22) 0%,rgba(72,127,255,.05) 100%)!important;border-color:rgba(102,156,255,.30)!important;color:#b6d1ff!important;font-weight:600!important;box-shadow:0 6px 18px rgba(24,70,150,.16),inset 0 1px 0 rgba(255,255,255,.06);}',
    'nav[aria-label="队员端导航"] a[aria-current="page"] svg{opacity:1;filter:drop-shadow(0 0 8px rgba(105,160,255,.4));}',
    'nav[aria-label="队员端导航"] a[aria-current="page"]::after{content:\'\';position:absolute;left:16px;right:16px;bottom:-1.5px;height:1.5px;border-radius:999px!important;background:linear-gradient(90deg,rgba(255,213,138,0) 0%,#ffd58a 10%,#ff8f3f 90%,rgba(255,143,63,0) 100%);filter:drop-shadow(0 0 3px rgba(255,163,73,.35)) drop-shadow(0 0 7px rgba(255,163,73,.22));}',
    '.hy-side .hy-side-user{border-top-color:rgba(255,255,255,.07)!important;background:rgba(4,9,17,.22);}',
    '.hy-side .hy-side-user > div:first-child > div:first-child{background:linear-gradient(135deg,rgba(255,173,82,.22),rgba(255,255,255,.04))!important;color:#ffd18c!important;box-shadow:0 0 0 1px rgba(255,190,110,.18),0 6px 16px rgba(0,0,0,.2);}',
    '.hy-side .hy-side-user button{border-radius:10px!important;color:#9bacc7!important;}',
    '.hy-side .hy-side-user button:hover{background:rgba(255,255,255,.045)!important;color:#f1f6ff!important;}',
    '.hy-page .hy-profile-row{align-items:center!important;padding:16px!important;}',
    '.hy-page .hy-profile-row > * + *{margin-top:0!important;}',
    '.hy-page .hy-profile-ident{align-items:center!important;}',
    '.hy-page .hy-profile-ident > div{align-self:center!important;display:flex;flex-direction:column;justify-content:center;}',
    '.hy-page .hy-profile-ident .personnel-photo{align-self:center!important;}',
    '.hy-team-duty-card{display:flex!important;flex-direction:column;width:100%;padding:0!important;text-align:left!important;font:inherit!important;color:inherit!important;overflow:hidden;min-height:0;}',
    '.hy-team-duty-card:hover{border-color:rgba(255,196,120,.28)!important;box-shadow:0 22px 50px rgba(0,0,0,.28),0 0 0 1px rgba(255,196,120,.06)!important;}',
    '.hy-team-duty-inner{padding:13px 16px 12px;display:flex;flex-direction:column;gap:10px;flex:1;min-height:0;}',
    '.hy-team-duty-head{display:flex;align-items:center;gap:10px;}',
    '.hy-team-duty-text{min-width:0;flex:1;display:block;}',
    '.hy-team-duty-icon{width:32px;height:32px;flex:none;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(79,138,255,.18),rgba(79,138,255,.04));border:1px solid rgba(102,156,255,.24);color:#8fb8ff;}',
    '.hy-team-duty-icon svg{width:17px;height:17px;}',
    '.hy-team-duty-title{display:block;font-size:15px;line-height:1.4;font-weight:600;color:#eef4ff;letter-spacing:.01em;}',
    '.hy-team-duty-sub{display:block;margin-top:2px;font-size:11px;line-height:1.45;color:rgba(143,165,198,.78);}',
    '.hy-team-duty-arrow{margin-left:auto;color:rgba(143,165,198,.6);flex:none;display:inline-flex;}',
    '.hy-team-duty-arrow svg{width:16px;height:16px;}',
    '.hy-team-duty-stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;}',
    '.hy-team-stat{min-width:0;display:flex;align-items:center;justify-content:center;gap:2px;padding:4px 2px;border-radius:7px;border:1px solid rgba(255,255,255,.065);background:rgba(255,255,255,.026);font:inherit;font-size:10px;color:#9bafcc;line-height:1;white-space:nowrap;cursor:pointer;transition:background .18s ease,border-color .18s ease,color .18s ease;}',
    '.hy-team-stat:hover{background:rgba(255,255,255,.055);color:#dce8f8;}',
    '.hy-team-stat.active{border-color:rgba(102,156,255,.35);background:linear-gradient(90deg,rgba(72,127,255,.20),rgba(72,127,255,.06));color:#cfe2ff;}',
    '.hy-team-stat.active b{color:#fff;}',
    '.hy-team-dot{width:6px;height:6px;border-radius:50%;flex:none;}',
    '.hy-team-dot.on,.hy-team-status.on .hy-team-status-dot{background:#35d07f;}',
    '.hy-team-dot.trip,.hy-team-status.trip .hy-team-status-dot{background:#b08cff;}',
    '.hy-team-dot.rest,.hy-team-status.rest .hy-team-status-dot{background:#ffc857;}',
    '.hy-team-dot.training,.hy-team-status.training .hy-team-status-dot{background:#4f9cff;}',
    '.hy-team-dot.secondment,.hy-team-status.secondment .hy-team-status-dot{background:#4ad6c7;}',
    '.hy-team-dot.leave,.hy-team-status.leave .hy-team-status-dot{background:#ff8a5b;}',
    '.hy-team-status.training{color:#8bb8ff;background:rgba(79,156,255,.13);border:1px solid rgba(79,156,255,.28);}',
    '.hy-team-status.secondment{color:#76e4d7;background:rgba(74,214,199,.13);border:1px solid rgba(74,214,199,.28);}',
    '.hy-team-status.leave{color:#ffab84;background:rgba(255,138,91,.13);border:1px solid rgba(255,138,91,.28);}',
    '.hy-team-stat b{font-size:11px;font-weight:600;color:#eef4ff;margin-left:1px;font-variant-numeric:tabular-nums;}',
    '.hy-team-duty-list{display:block;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 -4px;padding:0 4px 2px;scrollbar-width:thin;scrollbar-color:rgba(130,154,190,.3) transparent;}',
    '.hy-team-duty-list::-webkit-scrollbar{width:6px;}',
    '.hy-team-duty-list::-webkit-scrollbar-track{background:transparent;}',
    '.hy-team-duty-list::-webkit-scrollbar-thumb{background:rgba(130,154,190,.26);border-radius:999px;}',
    '.hy-team-duty-list::-webkit-scrollbar-thumb:hover{background:rgba(130,154,190,.42);}',
    '.hy-team-inline-row{display:flex;align-items:center;gap:9px;padding:8px 6px;border-bottom:1px solid rgba(255,255,255,.05);border-radius:8px;transition:background .18s ease;}',
    '.hy-team-inline-row:last-child{border-bottom:0;}',
    '.hy-team-inline-row:hover{background:rgba(255,255,255,.035);}',
    '.hy-team-inline-avatar{width:32px;height:32px;flex:none;border-radius:50%;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(255,180,92,.18),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.1);color:#ffd49b;font-size:12px;font-weight:600;}',
    '.hy-team-inline-avatar img{width:100%;height:100%;object-fit:cover;display:block;}',
    '.hy-team-inline-main{min-width:0;flex:1;}',
    '.hy-team-inline-name{display:flex;align-items:center;min-width:0;font-size:13px;font-weight:600;color:#eef4ff;line-height:1.35;}',
    '.hy-team-inline-name-link{min-width:0;color:inherit;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:color .16s ease;}',
    '.hy-team-inline-name-link:hover{color:#8fb8ff;text-decoration:underline;}',
    '.hy-team-inline-name-link:focus-visible{outline:1px solid rgba(102,156,255,.6);outline-offset:2px;border-radius:4px;}',
    '.hy-team-inline-meta{margin-top:2px;font-size:11px;color:rgba(143,165,198,.75);line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.hy-duty-current > div{padding:12px 16px!important;}',
    '.hy-duty-current > div > div:first-child{width:50px!important;height:50px!important;}',
    '.hy-duty-current > div > div:first-child svg{width:26px!important;height:26px!important;}',
    '.hy-duty-current > div > div:nth-child(2){margin-top:6px!important;font-size:20px!important;line-height:1.2!important;}',
    '.hy-duty-current > div > span{margin-top:4px!important;}',
    '.hy-duty-current > div > div:nth-child(4){margin-top:3px!important;font-size:11px!important;}',
    '.hy-duty-current > div > button{margin-top:8px!important;height:32px!important;min-height:0!important;padding:5px 16px!important;font-size:13px!important;}',
    '.hy-duty-current > div > :last-child:not(button){margin-top:4px!important;font-size:11px!important;line-height:1.35!important;}',
    '@media (min-width:768px){.hy-duty-grid.hy-duty-grid{grid-template-rows:auto 1fr auto!important;}.hy-duty-grid > .hy-duty-current{grid-column:1!important;grid-row:1!important;align-self:start!important;}.hy-duty-grid > .hy-team-duty-card{grid-column:1!important;grid-row:2!important;align-self:stretch!important;}.hy-duty-grid > .hy-duty-history{grid-column:1!important;grid-row:3!important;height:auto!important;align-self:stretch!important;}.hy-duty-grid > .hy-duty-maincol{display:contents!important;}.hy-duty-grid > .hy-duty-maincol > :first-child{grid-column:2!important;grid-row:1 / span 2!important;align-self:start!important;}.hy-duty-grid > .hy-duty-maincol > :not(:first-child){grid-column:2!important;grid-row:3!important;}}',
    '@media (max-width:767px){.hy-team-duty-card{max-height:520px;}.hy-team-duty-list{min-height:160px;}}',
    '#hy-team-duty-modal{position:fixed;inset:0;z-index:10000;display:none;font-family:inherit;}',
    '#hy-team-duty-modal.open{display:block;}',
    '.hy-team-modal-backdrop{position:absolute;inset:0;background:rgba(2,7,15,.74);backdrop-filter:blur(5px);}',
    '.hy-team-modal-dialog{position:relative;margin:5vh auto 0;width:min(760px,calc(100vw - 28px));max-height:88vh;display:flex;flex-direction:column;border-radius:18px;border:1px solid rgba(155,181,224,.2);background:linear-gradient(160deg,#111c30 0%,#0a121f 100%);box-shadow:0 30px 90px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.05);overflow:hidden;}',
    '.hy-team-modal-head{display:flex;align-items:flex-start;gap:12px;padding:20px 22px 10px;flex:none;}',
    '.hy-team-modal-icon{width:38px;height:38px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(255,180,92,.18),rgba(255,255,255,.03));border:1px solid rgba(255,190,110,.22);color:#ffcf91;flex:none;}',
    '.hy-team-modal-title{font-size:20px;font-weight:650;color:#f3f7ff;line-height:1.3;letter-spacing:.01em;}',
    '.hy-team-modal-sub{margin-top:3px;font-size:12px;color:rgba(143,165,198,.82);line-height:1.5;}',
    '.hy-team-modal-close{margin-left:auto;width:34px;height:34px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:9px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.035);color:#a9b9d1;cursor:pointer;transition:background .18s,color .18s;}',
    '.hy-team-modal-close:hover{background:rgba(255,255,255,.08);color:#fff;}',
    '.hy-team-modal-close svg{width:18px;height:18px;}',
    '.hy-team-modal-tabs{display:flex;flex-wrap:wrap;gap:8px;padding:6px 22px 14px;border-bottom:1px solid rgba(255,255,255,.06);flex:none;}',
    '.hy-team-tab{display:inline-flex;align-items:center;gap:7px;padding:8px 13px;border-radius:9px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.03);color:#a7b9d2;font-size:13px;line-height:1;cursor:pointer;transition:background .18s,border-color .18s,color .18s;}',
    '.hy-team-tab b{font-size:12px;color:#d9e5f8;font-weight:600;}',
    '.hy-team-tab:hover{background:rgba(255,255,255,.06);color:#e5edf9;}',
    '.hy-team-tab.active{border-color:rgba(102,156,255,.35);background:linear-gradient(90deg,rgba(72,127,255,.22),rgba(72,127,255,.07));color:#cfe2ff;}',
    '.hy-team-tab.active b{color:#fff;}',
    '.hy-team-modal-body{padding:14px 22px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;min-height:120px;scrollbar-width:thin;scrollbar-color:rgba(130,154,190,.3) transparent;}',
    '.hy-team-modal-body::-webkit-scrollbar{width:6px;}',
    '.hy-team-modal-body::-webkit-scrollbar-track{background:transparent;}',
    '.hy-team-modal-body::-webkit-scrollbar-thumb{background:rgba(130,154,190,.26);border-radius:999px;}',
    '.hy-team-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.065);background:rgba(255,255,255,.025);transition:background .18s,border-color .18s;}',
    '.hy-team-row:hover{background:rgba(255,255,255,.045);border-color:rgba(255,255,255,.11);}',
    '.hy-team-row-avatar{width:38px;height:38px;flex:none;border-radius:50%;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(255,180,92,.18),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.1);color:#ffd49b;font-size:14px;font-weight:600;}',
    '.hy-team-row-avatar img{width:100%;height:100%;object-fit:cover;display:block;}',
    '.hy-team-row-main{min-width:0;flex:1;}',
    '.hy-team-row-name{font-size:14px;font-weight:600;color:#f0f6ff;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.hy-team-row-meta{margin-top:3px;font-size:11px;color:rgba(143,165,198,.78);line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.hy-team-status{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:999px;font-size:11px;line-height:1;font-weight:500;white-space:nowrap;flex:none;}',
    '.hy-team-status-dot{width:6px;height:6px;border-radius:50%;display:inline-block;}',
    '.hy-team-status.on{color:#67e39e;background:rgba(53,208,127,.12);border:1px solid rgba(53,208,127,.22);}',
    '.hy-team-status.trip{color:#c4abff;background:rgba(176,140,255,.12);border:1px solid rgba(176,140,255,.22);}',
    '.hy-team-status.rest{color:#ffd274;background:rgba(255,200,87,.12);border:1px solid rgba(255,200,87,.22);}',
    '.hy-team-empty,.hy-team-modal-loading{padding:38px 10px;text-align:center;color:rgba(143,165,198,.78);font-size:13px;line-height:1.6;}',
    '.hy-team-retry{margin-top:10px;padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#cfe0f7;font-size:12px;cursor:pointer;}',
    '@media (max-width:640px){.hy-team-modal-dialog{margin:3vh auto 0;max-height:92vh;}.hy-team-modal-head{padding:16px 16px 8px;}.hy-team-modal-tabs{padding:6px 16px 12px;}.hy-team-modal-body{padding:12px 16px 16px;}.hy-team-modal-title{font-size:18px;}}',
    '.hy-dispatch-status{border-radius:999px!important;background:rgba(53,208,127,.12)!important;border-color:rgba(53,208,127,.22)!important;color:#67e39e!important;box-shadow:none!important;}',
    '.hy-dispatch-status .status-dot{background:#35d07f!important;}',
    '.hy-dispatch-status.d-trip{background:rgba(176,140,255,.12)!important;border-color:rgba(176,140,255,.22)!important;color:#c4abff!important;}',
    '.hy-dispatch-status.d-trip .status-dot{background:#b08cff!important;}',
    '.hy-dispatch-status.d-training{background:rgba(79,156,255,.13)!important;border-color:rgba(79,156,255,.28)!important;color:#8bb8ff!important;}',
    '.hy-dispatch-status.d-training .status-dot{background:#4f9cff!important;}',
    '.hy-dispatch-status.d-secondment{background:rgba(74,214,199,.13)!important;border-color:rgba(74,214,199,.28)!important;color:#76e4d7!important;}',
    '.hy-dispatch-status.d-secondment .status-dot{background:#4ad6c7!important;}',
    '.hy-dispatch-status.d-rest{background:rgba(255,200,87,.12)!important;border-color:rgba(255,200,87,.22)!important;color:#ffd274!important;}',
    '.hy-dispatch-status.d-rest .status-dot{background:#ffc857!important;}',
    '.hy-dispatch-status.d-leave{background:rgba(255,138,91,.13)!important;border-color:rgba(255,138,91,.28)!important;color:#ffab84!important;}',
    '.hy-dispatch-status.d-leave .status-dot{background:#ff8a5b!important;}',
    '.hy-dispatch-table{display:block!important;width:100%!important;border-collapse:separate!important;border-spacing:0!important;}',
    '.hy-dispatch-table thead{display:block!important;}',
    '.hy-dispatch-table thead tr{display:grid!important;grid-template-columns:44px 96px 88px 88px minmax(160px,1fr) 130px 84px 190px;align-items:center;column-gap:16px;padding:9px 16px!important;background:rgba(255,255,255,.025)!important;border-bottom:1px solid rgba(255,255,255,.06)!important;}',
    '.hy-dispatch-table thead th{padding:0!important;grid-row:1;font-size:12px;font-weight:500;color:rgba(147,166,195,.78);text-align:left;white-space:nowrap;}',
    '.hy-dispatch-table thead tr::before{content:\'\';grid-column:1;grid-row:1;}',
    '.hy-dispatch-table thead tr::after{content:\'编号\';grid-column:3;grid-row:1;text-align:center;font-size:12px;font-weight:500;color:rgba(147,166,195,.78);white-space:nowrap;}',
    '.hy-dispatch-table thead th:nth-child(1){grid-column:2;text-align:center;}',
    '.hy-dispatch-table thead th:nth-child(2){grid-column:4;text-align:center;}',
    '.hy-dispatch-table thead th:nth-child(3){grid-column:5;text-align:left;}',
    '.hy-dispatch-table thead th:nth-child(4){grid-column:6;text-align:left;}',
    '.hy-dispatch-table thead th:nth-child(5){grid-column:7;text-align:center;}',
    '.hy-dispatch-table thead th:nth-child(6){grid-column:8;text-align:right;}',
    '.hy-dispatch-table tbody{display:block!important;}',
    '.hy-dispatch-table tbody tr{display:grid!important;grid-template-columns:44px 96px 88px 88px minmax(160px,1fr) 130px 84px 190px;align-items:center;column-gap:16px;padding:10px 16px!important;border:0!important;border-bottom:1px solid rgba(255,255,255,.06)!important;}',
    '.hy-dispatch-table tbody tr:last-child{border-bottom:0!important;}',
    '.hy-dispatch-table tbody tr:hover{background:rgba(255,255,255,.03)!important;}',
    '.hy-dispatch-table tbody tr::before{grid-column:1;grid-row:1;content:attr(data-hy-initial);display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:9px;font-size:15px;font-weight:700;color:#9dc0ff;background:rgba(79,156,255,.12);border:1px solid rgba(255,255,255,.08);overflow:hidden;}',
    '.hy-dispatch-table tbody tr[data-hy-avatar="1"]::before{color:transparent;background-image:var(--hy-avatar),linear-gradient(135deg,rgba(79,156,255,.18),rgba(79,156,255,.06));background-size:cover;background-position:center;}',
    '.hy-dispatch-table tbody tr td{padding:0!important;border:0!important;align-self:center!important;white-space:normal!important;min-width:0;}',
    '.hy-dispatch-table tbody tr td:nth-child(1){display:contents!important;}',
    '.hy-dispatch-table tbody tr td:nth-child(1) > div:first-child{grid-column:2;grid-row:1;align-self:center;justify-self:stretch;text-align:center;font-size:14px;font-weight:600;line-height:1.3;color:#eaf2ff;white-space:nowrap;}',
    '.hy-dispatch-table tbody tr td:nth-child(1) > div + div{grid-column:3;grid-row:1;align-self:center;justify-self:stretch;text-align:center;font-size:12px;line-height:1.3;color:rgba(147,166,195,.85);font-weight:400;white-space:nowrap;}',
    '.hy-dispatch-table tbody tr td:nth-child(2){display:inline-flex!important;align-items:center;justify-self:center;grid-column:4;grid-row:1;padding:2px 8px!important;border-width:1px!important;border-style:solid!important;border-radius:999px!important;font-size:12px!important;line-height:1.3!important;white-space:nowrap!important;}',
    '.hy-dispatch-table tbody tr td:nth-child(3){grid-column:5;grid-row:1;display:flex;flex-direction:column;align-items:flex-start;gap:2px;font-size:12px;line-height:1.4;color:rgba(147,166,195,.8);}',
    '.hy-dispatch-table tbody tr td:nth-child(3) > div:first-child{font-size:12px;line-height:1.4;color:rgba(147,166,195,.8);}',
    '.hy-dispatch-table tbody tr td:nth-child(3) > div:last-child{font-size:12px;line-height:1.4;margin-top:0!important;}',
    '.hy-dispatch-table tbody tr td:nth-child(4){grid-column:6;grid-row:1;display:block!important;}',
    '.hy-dispatch-table tbody tr td:nth-child(4) > div{display:flex!important;flex-direction:column!important;align-items:flex-start!important;gap:4px!important;}',
    '.hy-dispatch-table tbody tr td:nth-child(5){grid-column:7;grid-row:1;justify-self:center;text-align:center;white-space:nowrap;}',
    '.hy-dispatch-table tbody tr td:nth-child(6){grid-column:8;grid-row:1;justify-self:end;text-align:right;white-space:nowrap;}',
    '.hy-dispatch-table tbody tr td:nth-child(6) > div{gap:6px!important; justify-content:flex-end;}'
  ].join('\n');

  function ensureStyle() {
    if (document.getElementById('hy-dashboard-style')) return;
    var st = document.createElement('style');
    st.id = 'hy-dashboard-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function addAll(el, names) {
    for (var i = 0; i < names.length; i++) el.classList.add(names[i]);
  }

  var teamDutyState = { items: null, loading: null, error: null };
  var teamDutyActiveTab = '在岗';
  var teamDutyInlineTab = '在岗';
  var teamDutyTabs = ['在岗', '出差', '培训', '借调', '休息', '请假'];

  function teamDutyGroups(items) {
    var groups = { '在岗': [], '出差': [], '培训': [], '借调': [], '休息': [], '请假': [] };
    for (var i = 0; i < items.length; i++) {
      var status = items[i].onDutyStatus || '';
      if (status === '公差') status = '出差';
      if (groups[status]) groups[status].push(items[i]);
    }
    return groups;
  }

  function updateTeamDutySummary() {
    var items = teamDutyState.items;
    var groups = items ? teamDutyGroups(items) : null;
    var map = { 'hy-team-count-on': '在岗', 'hy-team-count-trip': '出差', 'hy-team-count-training': '培训', 'hy-team-count-secondment': '借调', 'hy-team-count-rest': '休息', 'hy-team-count-leave': '请假' };
    for (var id in map) {
      var el = document.getElementById(id);
      if (el) el.textContent = groups ? String(groups[map[id]].length) : '—';
    }
  }

  function renderTeamDutyInline() {
    var list = document.getElementById('hy-team-duty-list');
    if (!list) return;
    var tabEls = document.querySelectorAll('#hy-team-duty-card [data-team-inline-tab]');
    for (var t = 0; t < tabEls.length; t++) {
      if (tabEls[t].getAttribute('data-team-inline-tab') === teamDutyInlineTab) tabEls[t].classList.add('active');
      else tabEls[t].classList.remove('active');
    }
    list.innerHTML = '';
    if (!teamDutyState.items) {
      var loading = document.createElement('div');
      loading.className = 'hy-team-empty';
      loading.textContent = teamDutyState.error ? '加载失败，请刷新页面重试' : '正在加载在岗人员...';
      list.appendChild(loading);
      return;
    }
    var groups = teamDutyGroups(teamDutyState.items);
    var items = groups[teamDutyInlineTab] || [];
    if (!items.length) {
      var empty = document.createElement('div');
      empty.className = 'hy-team-empty';
      empty.textContent = '当前分类暂无人员';
      list.appendChild(empty);
      return;
    }
    for (var i = 0; i < items.length; i++) {
      var p = items[i];
      var row = document.createElement('div');
      row.className = 'hy-team-inline-row';
      var avatar = document.createElement('div');
      avatar.className = 'hy-team-inline-avatar';
      if (p.avatarUrl) {
        var img = document.createElement('img');
        img.src = p.avatarUrl;
        img.alt = (p.name || '') + ' 头像';
        img.loading = 'lazy';
        avatar.appendChild(img);
      } else {
        avatar.textContent = (p.name || '?').slice(0, 1);
      }
      var main = document.createElement('div');
      main.className = 'hy-team-inline-main';
      var name = document.createElement('div');
      name.className = 'hy-team-inline-name';
      var statusValue = p.onDutyStatus === '公差' ? '出差' : (p.onDutyStatus || teamDutyInlineTab);
      var dotClass = statusValue === '在岗' ? 'on' : statusValue === '出差' ? 'trip' : statusValue === '培训' ? 'training' : statusValue === '借调' ? 'secondment' : statusValue === '休息' ? 'rest' : statusValue === '请假' ? 'leave' : 'on';
      var dutyBase = (window.__BASENAME__ || '').replace(/\/$/, '');
      var nameText = document.createElement('a');
      nameText.className = 'hy-team-inline-name-link';
      nameText.href = dutyBase + '/admin/personnel/' + encodeURIComponent(p.id);
      nameText.textContent = p.name || '未命名';
      name.appendChild(nameText);
      var meta = document.createElement('div');
      meta.className = 'hy-team-inline-meta';
      meta.textContent = (p.position || '—') + ' · ' + (p.unit || '—');
      main.appendChild(name);
      main.appendChild(meta);
      var badge = document.createElement('span');
      badge.className = 'hy-team-status ' + dotClass;
      var badgeDot = document.createElement('span');
      badgeDot.className = 'hy-team-status-dot';
      badge.appendChild(badgeDot);
      badge.appendChild(document.createTextNode(statusValue));
      row.appendChild(avatar);
      row.appendChild(main);
      row.appendChild(badge);
      list.appendChild(row);
    }
  }

  function loadTeamDuty() {
    if (teamDutyState.items) return Promise.resolve(teamDutyState.items);
    if (teamDutyState.loading) return teamDutyState.loading;
    var token = localStorage.getItem('red_eagle_token');
    if (!token) {
      teamDutyState.error = new Error('未登录');
      return Promise.reject(teamDutyState.error);
    }
    var base = (window.__BASENAME__ || '').replace(/\/$/, '');
    var headers = { 'X-App-Auth-Token': 'Bearer ' + token };
    var csrf = document.cookie.match(/(?:^|; )suda-csrf-token=([^;]+)/);
    if (csrf) headers['X-Suda-Csrf-Token'] = decodeURIComponent(csrf[1]);
    function fetchTeamDutyData(url) {
      return fetch(url, { headers: headers }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      });
    }
    teamDutyState.loading = fetchTeamDutyData(base + '/api/personnel?page=1&pageSize=100')
      .catch(function () {
        return fetchTeamDutyData(base + '/api/dispatch/personnel?page=1&pageSize=100');
      })
      .then(function (data) {
        teamDutyState.items = (data && data.items) || [];
        teamDutyState.loading = null;
        teamDutyState.error = null;
        updateTeamDutySummary();
        renderTeamDutyInline();
        return teamDutyState.items;
      })
      .catch(function (err) {
        teamDutyState.loading = null;
        teamDutyState.error = err;
        updateTeamDutySummary();
        renderTeamDutyInline();
        throw err;
      });
    return teamDutyState.loading;
  }

  function getTeamDutyModal() {
    var modal = document.getElementById('hy-team-duty-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'hy-team-duty-modal';
    modal.innerHTML =
      '<div class="hy-team-modal-backdrop" data-team-close></div>' +
      '<div class="hy-team-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="hy-team-modal-title">' +
        '<div class="hy-team-modal-head">' +
          '<span class="hy-team-modal-icon"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path></svg></span>' +
          '<div><div class="hy-team-modal-title" id="hy-team-modal-title">全队在岗状态</div><div class="hy-team-modal-sub" id="hy-team-modal-sub">正在加载全队人员...</div></div>' +
          '<button type="button" class="hy-team-modal-close" data-team-close aria-label="关闭"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg></button>' +
        '</div>' +
        '<div class="hy-team-modal-tabs" id="hy-team-modal-tabs"></div>' +
        '<div class="hy-team-modal-body" id="hy-team-modal-body"></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-team-close]')) { closeTeamDutyModal(); return; }
      var tab = ev.target.closest('[data-team-tab]');
      if (tab) {
        teamDutyActiveTab = tab.getAttribute('data-team-tab');
        renderTeamDutyModal();
        return;
      }
      if (ev.target.closest('[data-team-retry]')) {
        teamDutyState.loading = null;
        teamDutyState.error = null;
        renderTeamDutyLoading();
        loadTeamDuty().then(function () { renderTeamDutyModal(); }).catch(function () { renderTeamDutyError(); });
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        var m = document.getElementById('hy-team-duty-modal');
        if (m && m.classList.contains('open')) closeTeamDutyModal();
      }
    });
    return modal;
  }

  function closeTeamDutyModal() {
    var modal = document.getElementById('hy-team-duty-modal');
    if (modal) modal.classList.remove('open');
  }

  function renderTeamDutyLoading() {
    var modal = getTeamDutyModal();
    var sub = document.getElementById('hy-team-modal-sub');
    var tabs = document.getElementById('hy-team-modal-tabs');
    var body = document.getElementById('hy-team-modal-body');
    if (sub) sub.textContent = '正在加载全队人员...';
    if (tabs) tabs.innerHTML = '';
    if (body) body.innerHTML = '<div class="hy-team-modal-loading">正在加载全队人员状态...</div>';
  }

  function renderTeamDutyError() {
    var modal = getTeamDutyModal();
    var sub = document.getElementById('hy-team-modal-sub');
    var body = document.getElementById('hy-team-modal-body');
    if (sub) sub.textContent = '暂时无法加载全队人员数据';
    if (body) body.innerHTML = '<div class="hy-team-empty">加载失败，请稍后重试<br><button type="button" class="hy-team-retry" data-team-retry>重新加载</button></div>';
  }

  function renderTeamDutyTabs(groups) {
    var tabs = document.getElementById('hy-team-modal-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    for (var t = 0; t < teamDutyTabs.length; t++) {
      var tabName = teamDutyTabs[t];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hy-team-tab' + (teamDutyActiveTab === tabName ? ' active' : '');
      btn.setAttribute('data-team-tab', tabName);
      btn.appendChild(document.createTextNode(tabName + ' '));
      var count = document.createElement('b');
      count.textContent = String(groups[tabName].length);
      btn.appendChild(count);
      tabs.appendChild(btn);
    }
  }

  function renderTeamDutyModal() {
    var modal = getTeamDutyModal();
    if (teamDutyState.error && !teamDutyState.items) { renderTeamDutyError(); return; }
    var items = teamDutyState.items || [];
    var groups = teamDutyGroups(items);
    var sub = document.getElementById('hy-team-modal-sub');
    if (sub) sub.textContent = '共 ' + items.length + ' 人 · 在岗 ' + groups['在岗'].length + ' · 公差 ' + groups['公差'].length + ' · 休息 ' + groups['休息'].length;
    renderTeamDutyTabs(groups);
    var body = document.getElementById('hy-team-modal-body');
    if (!body) return;
    body.innerHTML = '';
    var list = groups[teamDutyActiveTab] || [];
    if (!list.length) {
      var empty = document.createElement('div');
      empty.className = 'hy-team-empty';
      empty.textContent = '当前分类暂无人员';
      body.appendChild(empty);
      return;
    }
    var statusClass = teamDutyActiveTab === '在岗' ? 'on' : (teamDutyActiveTab === '公差' ? 'trip' : 'rest');
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var row = document.createElement('div');
      row.className = 'hy-team-row';
      var avatar = document.createElement('div');
      avatar.className = 'hy-team-row-avatar';
      if (p.avatarUrl) {
        var img = document.createElement('img');
        img.src = p.avatarUrl;
        img.alt = (p.name || '') + ' 头像';
        img.loading = 'lazy';
        avatar.appendChild(img);
      } else {
        avatar.textContent = (p.name || '?').slice(0, 1);
      }
      var main = document.createElement('div');
      main.className = 'hy-team-row-main';
      var name = document.createElement('div');
      name.className = 'hy-team-row-name';
      name.textContent = p.name || '未命名';
      var meta = document.createElement('div');
      meta.className = 'hy-team-row-meta';
      meta.textContent = (p.position || '—') + ' · ' + (p.unit || '—');
      main.appendChild(name);
      main.appendChild(meta);
      var badge = document.createElement('span');
      badge.className = 'hy-team-status ' + statusClass;
      var dot = document.createElement('span');
      dot.className = 'hy-team-status-dot';
      badge.appendChild(dot);
      badge.appendChild(document.createTextNode(teamDutyActiveTab));
      row.appendChild(avatar);
      row.appendChild(main);
      row.appendChild(badge);
      body.appendChild(row);
    }
  }

  function openTeamDutyModal() {
    var modal = getTeamDutyModal();
    teamDutyActiveTab = '在岗';
    modal.classList.add('open');
    if (teamDutyState.items) { renderTeamDutyModal(); return; }
    renderTeamDutyLoading();
    loadTeamDuty().then(function () { renderTeamDutyModal(); }).catch(function () { renderTeamDutyError(); });
  }

  function sizeTeamDutyCard() {
    var card = document.getElementById('hy-team-duty-card');
    if (!card) return;
    if (window.innerWidth < 768) {
      if (card.style.height) card.style.height = '';
      return;
    }
    var grid = card.parentElement;
    if (!grid) return;
    var maincol = grid.querySelector(':scope > .hy-duty-maincol');
    if (!maincol) return;
    var anchor = maincol.firstElementChild || maincol;
    var target = anchor.getBoundingClientRect().bottom;
    var top = card.getBoundingClientRect().top;
    var desired = Math.max(220, Math.floor(target - top));
    if (Math.abs(card.getBoundingClientRect().height - desired) > 1) card.style.height = desired + 'px';
  }

  function injectTeamDutyCard() {
    if (location.pathname.indexOf('/member/duty') < 0) return;
    var titleEl = null;
    var nodes = document.querySelectorAll('main div, main span');
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].children.length === 0 && nodes[i].textContent.trim() === '状态变更记录') { titleEl = nodes[i]; break; }
    }
    if (!titleEl) return;
    var historyCard = titleEl.closest('.card-accent') || titleEl.closest('[class*="rounded-xl"]');
    if (!historyCard) return;
    var grid = historyCard.parentElement;
    if (!grid) return;
    grid.classList.add('hy-duty-grid');
    if (grid.children[0] && !grid.children[0].classList.contains('hy-duty-history')) grid.children[0].classList.add('hy-duty-current');
    historyCard.classList.add('hy-duty-history');
    for (var c = 0; c < grid.children.length; c++) {
      var child = grid.children[c];
      if (!child.classList.contains('hy-duty-current') && !child.classList.contains('hy-duty-history') && child.id !== 'hy-team-duty-card') child.classList.add('hy-duty-maincol');
    }
    if (document.getElementById('hy-team-duty-card')) return;
    var card = document.createElement('div');
    card.id = 'hy-team-duty-card';
    card.className = 'hy-card hy-team-duty-card';
    card.innerHTML =
      '<div class="hy-team-duty-inner">' +
        '<div class="hy-team-duty-head">' +
          '<span class="hy-team-duty-icon"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path></svg></span>' +
          '<span class="hy-team-duty-text"><span class="hy-team-duty-title">全队在岗状态</span><span class="hy-team-duty-sub">全队人员当前状态一览</span></span>' +
        '</div>' +
        '<div class="hy-team-duty-stats">' +
          '<button type="button" class="hy-team-stat active" data-team-inline-tab="在岗"><span class="hy-team-dot on"></span>在岗 <b id="hy-team-count-on">—</b></button>' +
          '<button type="button" class="hy-team-stat" data-team-inline-tab="出差"><span class="hy-team-dot trip"></span>出差 <b id="hy-team-count-trip">—</b></button>' +
          '<button type="button" class="hy-team-stat" data-team-inline-tab="培训"><span class="hy-team-dot training"></span>培训 <b id="hy-team-count-training">—</b></button>' +
          '<button type="button" class="hy-team-stat" data-team-inline-tab="借调"><span class="hy-team-dot secondment"></span>借调 <b id="hy-team-count-secondment">—</b></button>' +
          '<button type="button" class="hy-team-stat" data-team-inline-tab="休息"><span class="hy-team-dot rest"></span>休息 <b id="hy-team-count-rest">—</b></button>' +
          '<button type="button" class="hy-team-stat" data-team-inline-tab="请假"><span class="hy-team-dot leave"></span>请假 <b id="hy-team-count-leave">—</b></button>' +
        '</div>' +
        '<div class="hy-team-duty-list" id="hy-team-duty-list"></div>' +
      '</div>';
    card.addEventListener('click', function (ev) {
      var tab = ev.target.closest('[data-team-inline-tab]');
      if (!tab) return;
      teamDutyInlineTab = tab.getAttribute('data-team-inline-tab');
      renderTeamDutyInline();
    });
    grid.insertBefore(card, historyCard);
    updateTeamDutySummary();
    renderTeamDutyInline();
    loadTeamDuty().catch(function () {});
  }

  var dispatchStatusMap = { '在岗': 'on', '出差': 'trip', '公差': 'trip', '培训': 'training', '借调': 'secondment', '休息': 'rest', '请假': 'leave' };
  var dispatchAvatarMap = null;
  var dispatchAvatarLoading = false;
  var dispatchPositionMap = {
    '指挥员': ['border-status-pass/30', 'bg-status-pass/10', 'text-status-pass'],
    '突击手': ['border-primary/30', 'bg-primary/10', 'text-primary'],
    '狙击手': ['border-status-fail/30', 'bg-status-fail/10', 'text-status-fail'],
    '排爆手': ['border-status-warning/30', 'bg-status-warning/10', 'text-status-warning'],
    '破拆手': ['border-status-official/30', 'bg-status-official/10', 'text-status-official'],
    '无人机操作': ['border-status-secondment/30', 'bg-status-secondment/10', 'text-status-secondment'],
    '支援手': ['border-status-excellent/30', 'bg-status-excellent/10', 'text-status-excellent']
  };

  function applyDispatchAvatars() {
    if (!dispatchAvatarMap) return;
    var rows = document.querySelectorAll('.hy-dispatch-table tbody tr');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var name = row.getAttribute('data-hy-name') || '';
      var item = dispatchAvatarMap[name];
      if (!item || !item.avatarUrl) continue;
      var url = String(item.avatarUrl).replace(/"/g, '%22');
      row.style.setProperty('--hy-avatar', 'url("' + url + '")');
      row.setAttribute('data-hy-avatar', '1');
    }
  }

  function loadDispatchAvatars() {
    if (dispatchAvatarMap || dispatchAvatarLoading) return;
    var token = localStorage.getItem('red_eagle_token');
    if (!token) return;
    dispatchAvatarLoading = true;
    var base = (window.__BASENAME__ || '').replace(/\/$/, '');
    var headers = { 'X-App-Auth-Token': 'Bearer ' + token };
    var csrf = document.cookie.match(/(?:^|; )suda-csrf-token=([^;]+)/);
    if (csrf) headers['X-Suda-Csrf-Token'] = decodeURIComponent(csrf[1]);
    fetch(base + '/api/personnel?page=1&pageSize=100', { headers: headers })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.items) return;
        dispatchAvatarMap = {};
        for (var i = 0; i < data.items.length; i++) {
          var it = data.items[i];
          if (it && it.name) dispatchAvatarMap[it.name] = it;
        }
        applyDispatchAvatars();
      })
      .catch(function () {})
      .then(function () { dispatchAvatarLoading = false; });
  }

  function styleDispatchList() {
    if (location.pathname.indexOf('/admin/dispatch') < 0) return;
    var tables = document.querySelectorAll('main table');
    var target = null;
    for (var t = 0; t < tables.length; t++) {
      var txt = tables[t].textContent || '';
      if (txt.indexOf('今日报备') >= 0 && txt.indexOf('当前状态') >= 0) { target = tables[t]; break; }
    }
    if (!target) return;
    target.classList.add('hy-dispatch-table');
    var mobileList = document.querySelector('main div[class*="space-y-3"][class*="lg:hidden"]');
    if (mobileList) mobileList.classList.add('hy-dispatch-mobile-list');
    var rows = target.querySelectorAll('tbody tr');
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      var nameCell = row.cells ? row.cells[0] : null;
      var nameEl = nameCell ? (nameCell.querySelector('.font-medium') || nameCell) : null;
      var name = nameEl ? (nameEl.textContent || '').trim() : '';
      if (name) {
        row.setAttribute('data-hy-initial', name.charAt(0));
        row.setAttribute('data-hy-name', name);
        if (nameCell) nameCell.setAttribute('data-hy-initial', name.charAt(0));
      }
      if (nameCell) {
        var numEl = nameCell.children.length > 1 ? nameCell.children[1] : null;
        if (!numEl) {
          numEl = document.createElement('div');
          nameCell.appendChild(numEl);
        }
        var rawNum = (numEl.textContent || '').replace(/^\s*编号\s*/, '').trim();
        if (!rawNum) rawNum = '—';
        if ((numEl.textContent || '').trim() !== rawNum) numEl.textContent = rawNum;
      }
      var posCell = row.cells ? row.cells[1] : null;
      if (posCell) {
        var pos = (posCell.textContent || '').trim();
        var pcls = dispatchPositionMap[pos];
        if (pcls) {
          for (var pi = 0; pi < pcls.length; pi++) posCell.classList.add(pcls[pi]);
        }
      }
    }
    loadDispatchAvatars();
    applyDispatchAvatars();
  }

  function decorateDispatchStatus() {
    var dots = document.querySelectorAll('span.status-dot');
    for (var i = 0; i < dots.length; i++) {
      var badge = dots[i].parentElement;
      if (!badge) continue;
      var label = (badge.textContent || '').replace(/\s+/g, '');
      var key = dispatchStatusMap[label];
      if (!key) continue;
      if (badge.getAttribute('data-hy-dispatch-status') === key) continue;
      badge.classList.remove('d-on', 'd-trip', 'd-training', 'd-secondment', 'd-rest', 'd-leave');
      badge.classList.add('hy-dispatch-status', 'd-' + key);
      badge.setAttribute('data-hy-dispatch-status', key);
    }
  }

  function hideEditStatusField() {
    var dialogs = document.querySelectorAll('[role="dialog"]');
    for (var i = 0; i < dialogs.length; i++) {
      var dlg = dialogs[i];
      var titleEl = dlg.querySelector('h1, h2, h3');
      var title = titleEl ? (titleEl.textContent || '').trim() : '';
      if (title.indexOf('编辑') < 0) continue;
      var labels = dlg.querySelectorAll('label');
      for (var j = 0; j < labels.length; j++) {
        var text = (labels[j].textContent || '').replace(/\*/g, '').trim();
        if (text !== '在岗状态') continue;
        var field = labels[j].parentElement;
        if (field) field.style.setProperty('display', 'none', 'important');
      }
    }
  }

  function centerReadinessBar() {
    var cards = document.querySelectorAll('div[class*="max-w-[340px]"]');
    for (var i = 0; i < cards.length; i++) {
      if ((cards[i].textContent || '').indexOf('当前战备等级') >= 0) {
        cards[i].classList.add('hy-readiness-center');
        if (!cards[i].querySelector('button')) {
          cards[i].classList.add('hy-readiness-inner-center');
          if (!cards[i].classList.contains('hy-readiness-dot-inline')) {
            var row = cards[i].firstElementChild;
            var dot = row ? row.querySelector(':scope > span') : null;
            var content = row ? row.querySelector(':scope > .min-w-0.flex-1') : null;
            var statusEl = content ? content.lastElementChild : null;
            if (dot && content && statusEl) {
              dot.classList.add('hy-readiness-dot');
              statusEl.insertBefore(dot, statusEl.firstChild);
              cards[i].classList.add('hy-readiness-dot-inline');
            }
          }
        }
      }
    }
  }

  function enforcePostLoginTarget() {
    try {
      var target = sessionStorage.getItem('hy_post_login_target');
      if (!target) return;
      if (location.pathname === target) sessionStorage.removeItem('hy_post_login_target');
      else location.replace(target);
    } catch (e) {}
  }

  function styleCombatHero() {
    if (location.pathname.indexOf('/member/combat') < 0) return;
    var main = document.querySelector('main');
    if (!main) return;
    var cards = main.querySelectorAll('.rounded-xl');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var txt = card.textContent || '';
      if (txt.indexOf('标准差') < 0 || txt.indexOf('综合能力') < 0) continue;
      var h2 = card.querySelector('h2.type-name');
      if (!h2) continue;
      var left = h2.closest('.min-w-0');
      var top = left && left.parentElement;
      if (!left || !top) continue;
      card.classList.add('hy-combat-hero');
      top.classList.add('hy-hero-top');
      left.classList.add('hy-hero-left');
      h2.classList.add('hy-hero-name');
      var meta = left.children[1];
      if (meta) {
        meta.classList.add('hy-hero-meta');
        for (var m = 0; m < meta.children.length; m++) {
          if (m === 0) meta.children[m].classList.add('hy-hero-region');
          else meta.children[m].classList.add('hy-hero-rank');
        }
      }
      var right = top.children[1];
      if (!right) continue;
      right.classList.add('hy-hero-right');
      var scoreBox = right.children[0];
      var stdBox = right.children[1];
      var gradeBox = right.children[2];
      if (scoreBox) scoreBox.classList.add('hy-hero-score');
      if (stdBox) stdBox.classList.add('hy-hero-std');
      if (gradeBox) {
        gradeBox.classList.add('hy-hero-grade');
        var grade = (gradeBox.textContent || '').trim();
        card.classList.toggle('hy-grade-good', grade === '良好');
        card.classList.toggle('hy-grade-normal', grade !== '优秀' && grade !== '良好');
      }
      break;
    }
  }

  function decorateProfileStatusField(infoGrid) {
    var statusMap = { '在岗': 'on', '出差': 'trip', '公差': 'trip', '培训': 'training', '借调': 'secondment', '休息': 'rest', '请假': 'leave' };
    var children = infoGrid.children;
    for (var i = 0; i < children.length; i++) {
      var field = children[i];
      if (!field || field.getAttribute('data-hy-profile-status') === '1') continue;
      var label = field.firstElementChild;
      if (!label || (label.textContent || '').trim() !== '在岗状态') continue;
      var valueEl = field.querySelector('.mt-1') || field.lastElementChild;
      if (!valueEl || valueEl.querySelector('.hy-team-status')) continue;
      var val = (valueEl.textContent || '').trim();
      var cls = statusMap[val];
      if (!val || !cls) continue;
      valueEl.textContent = '';
      var badge = document.createElement('span');
      badge.className = 'hy-team-status hy-profile-status ' + cls;
      var dot = document.createElement('span');
      dot.className = 'hy-team-status-dot';
      badge.appendChild(dot);
      badge.appendChild(document.createTextNode(val));
      valueEl.appendChild(badge);
      field.setAttribute('data-hy-profile-status', '1');
    }
  }

  function unifyOutsideScopeBadges() {
    var els = document.querySelectorAll('body *');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var txt = (el.textContent || '').trim();
      if (txt !== '嘉兴市外' && txt !== '嘉兴市内') continue;
      if (el.closest('.hy-profile-scope')) continue;
      var nested = false;
      for (var j = 0; j < el.children.length; j++) {
        if ((el.children[j].textContent || '').trim() === txt) { nested = true; break; }
      }
      if (nested) continue;
      var target = el;
      if (!el.querySelector(':scope > svg')) {
        var parent = el.parentElement;
        if (parent && parent.querySelector(':scope > svg') && (parent.textContent || '').trim() === txt) target = parent;
      }
      target.classList.add(txt === '嘉兴市外' ? 'hy-scope-outside' : 'hy-scope-inside');
    }
  }

  function decorateProfileScopeField(infoGrid) {
    var children = infoGrid.children;
    for (var i = 0; i < children.length; i++) {
      var field = children[i];
      if (!field || field.getAttribute('data-hy-profile-scope') === '1') continue;
      var label = field.firstElementChild;
      if (!label || (label.textContent || '').trim() !== '在嘉情况') continue;
      var valueEl = field.querySelector('.mt-1') || field.lastElementChild;
      if (!valueEl || valueEl.querySelector('.hy-profile-scope')) continue;
      var val = (valueEl.textContent || '').trim();
      if (!val) continue;
      var outside = val.indexOf('市外') >= 0 || val === '嘉兴市外';
      var badge = document.createElement('span');
      badge.className = 'hy-profile-scope ' + (outside ? 'outside' : 'inside');
      badge.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle></svg>';
      badge.appendChild(document.createTextNode(val));
      valueEl.textContent = '';
      valueEl.appendChild(badge);
      field.setAttribute('data-hy-profile-scope', '1');
    }
  }

  function hideProfileDuplicateFields(infoCard) {
    if (!infoCard) return;
    var grid = infoCard.querySelector('.hy-profile-info-grid') || infoCard.querySelector('.grid');
    if (!grid) return;
    for (var hi = 0; hi < grid.children.length; hi++) {
      var hf = grid.children[hi];
      var hl = hf ? hf.firstElementChild : null;
      var htxt = hl ? (hl.textContent || '').trim() : '';
      if (htxt === '在岗状态' || htxt === '在嘉情况') hf.style.setProperty('display', 'none', 'important');
    }
  }

  function styleProfileRadarLayout() {
    if (location.pathname.indexOf('/member/profile') < 0) return;
    var main = document.querySelector('main');
    if (!main) return;
    var cards = main.querySelectorAll('.rounded-xl');
    var fiveCard = null;
    var infoCard = null;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var txt = card.textContent || '';
      if (!fiveCard && txt.indexOf('我的五维战力') >= 0 && card.querySelector('canvas')) fiveCard = card;
      if (!infoCard && txt.indexOf('基础信息') >= 0 && txt.indexOf('联系电话') >= 0) infoCard = card;
    }
    if (infoCard) hideProfileDuplicateFields(infoCard);
    if (!fiveCard || !infoCard) return;
    var echarts = fiveCard.querySelector('.echarts-for-react');
    var chartHost = echarts ? echarts.parentElement : null;
    if (!chartHost) return;
    infoCard.classList.add('hy-profile-info-card');
    var title = infoCard.querySelector('[data-slot="card-title"]');
    if (title) {
      title.classList.add('hy-profile-info-title');
      if (!title.querySelector('.hy-profile-radar-link')) {
        var base = (window.__BASENAME__ || '').replace(/\/$/, '');
        var link = document.createElement('a');
        link.className = 'hy-profile-radar-link';
        link.href = base + '/member/combat';
        link.innerHTML = '查看完整战力分析<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg>';
        title.appendChild(link);
      }
    }
    var body = infoCard.children[1];
    if (body) {
      body.classList.add('hy-profile-info-split');
      var infoGrid = body.querySelector(':scope > .grid') || body.firstElementChild;
      if (infoGrid) {
        infoGrid.classList.add('hy-profile-info-grid');
        if (window.innerWidth >= 1100) {
          infoGrid.style.setProperty('display', 'flex', 'important');
          infoGrid.style.setProperty('flex-wrap', 'wrap', 'important');
          infoGrid.style.setProperty('column-gap', '28px', 'important');
          infoGrid.style.setProperty('row-gap', '18px', 'important');
          for (var gi = 0; gi < infoGrid.children.length; gi++) {
            infoGrid.children[gi].style.setProperty('width', 'calc(50% - 14px)', 'important');
            infoGrid.children[gi].style.setProperty('min-width', '0', 'important');
          }
        }
        for (var hi = 0; hi < infoGrid.children.length; hi++) {
          var hf = infoGrid.children[hi];
          var hl = hf ? hf.firstElementChild : null;
          var htxt = hl ? (hl.textContent || '').trim() : '';
          if (htxt === '在岗状态' || htxt === '在嘉情况') hf.style.setProperty('display', 'none', 'important');
        }
        decorateProfileStatusField(infoGrid);
        decorateProfileScopeField(infoGrid);
      }
      var pane = body.querySelector('.hy-profile-radar-pane');
      if (!pane) {
        pane = document.createElement('div');
        pane.className = 'hy-profile-radar-pane';
        var radarTitle = document.createElement('div');
        radarTitle.className = 'hy-profile-radar-title';
        radarTitle.textContent = '五维战力图';
        pane.appendChild(radarTitle);
        chartHost.classList.add('hy-profile-radar-chart');
        pane.appendChild(chartHost);
        body.appendChild(pane);
      } else if (!pane.querySelector('.hy-profile-radar-title')) {
        var existingTitle = document.createElement('div');
        existingTitle.className = 'hy-profile-radar-title';
        existingTitle.textContent = '五维战力图';
        pane.insertBefore(existingTitle, pane.firstChild);
      }
    }
    fiveCard.classList.add('hy-profile-five-hidden');
  }

  function decorate() {
    var path = location.pathname;
    var main = document.querySelector('main');
    if (!main && path.indexOf('/login') >= 0) {
      document.body.classList.add('hy-page', 'hy-login');
      ensureStyle();
      var loginCard = document.querySelector('.rounded-xl');
      if (loginCard) addAll(loginCard, ['hy-card', 'hy-login-card']);
      var loginButtons = document.querySelectorAll('button');
      for (var b = 0; b < loginButtons.length; b++) {
        if (loginButtons[b].textContent.replace(/\s+/g, '') === '登录') loginButtons[b].classList.add('hy-login-submit');
      }
      return;
    }
    if (!main) return;
    main.classList.add('hy-page');
    ensureStyle();

    var aside = document.querySelector('aside');
    if (aside) {
      aside.classList.add('hy-side');
      var sideNav = aside.querySelector('nav');
      if (sideNav) sideNav.classList.add('hy-side-nav');
      var shortcutAsides = Array.prototype.slice.call(document.querySelectorAll('aside'));
      for (var sa = 0; sa < shortcutAsides.length; sa++) {
        var aAside = shortcutAsides[sa];
        if (aAside.querySelector('#hy-duty-shortcut, .hy-duty-shortcut')) continue;
        var dispatchLink = aAside.querySelector('a[href$="/admin/dispatch"]');
        if (!dispatchLink || !(dispatchLink.textContent || '').trim()) continue;
        var dutyShortcut = document.createElement('a');
        dutyShortcut.className = 'hy-duty-shortcut relative flex min-h-11 items-center gap-3 rounded-md border px-4 py-3 text-[15px] leading-6 transition-colors border-transparent text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground';
        if (!document.querySelector('#hy-duty-shortcut')) dutyShortcut.id = 'hy-duty-shortcut';
        dutyShortcut.href = dispatchLink.getAttribute('href').replace(/\/admin\/dispatch$/, '/member/duty');
        dutyShortcut.title = '在岗状态';
        dutyShortcut.setAttribute('aria-label', '在岗状态');
        dutyShortcut.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-shield size-5 shrink-0" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path></svg>在岗状态';
        dutyShortcut.addEventListener('click', function (ev) {
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
          ev.preventDefault();
          location.href = dutyShortcut.getAttribute('href');
        });
        dispatchLink.insertAdjacentElement('afterend', dutyShortcut);
      }
      var brand = aside.firstElementChild;
      if (brand) brand.classList.add('hy-side-brand');
      var readiness = aside.querySelector('[data-testid="readiness-card"]');
      if (readiness) readiness.classList.add('hy-side-ready');
      var sideUser = aside.lastElementChild;
      if (sideUser && sideUser !== sideNav) sideUser.classList.add('hy-side-user');
    }

    var root = main.querySelector('.rise');
    if (!root) root = main.querySelector(':scope > div > *') || main.querySelector(':scope > div') || main;
    var h1 = main.querySelector('h1');
    var hero = root.firstElementChild;
    if (!hero || !hero.querySelector || !hero.querySelector('h1')) {
      if (h1) {
        var el = h1;
        while (el.parentElement && el.parentElement !== root) el = el.parentElement;
        if (el.parentElement === root) hero = el;
      }
    }
    if (hero && hero.querySelector && hero.querySelector('h1')) {
      hero.classList.add('hy-hero');
      if (!hero.querySelector('[aria-hidden="true"][class*="w-1"]')) hero.classList.add('hy-hero-plain');
      var backButtons = hero.querySelectorAll('button');
      for (var bb = 0; bb < backButtons.length; bb++) {
        if (backButtons[bb].textContent.replace(/\s+/g, '') === '返回人员列表') {
          var titleBlock = backButtons[bb].nextElementSibling;
          if (titleBlock && titleBlock.querySelector('h1')) titleBlock.after(backButtons[bb]);
          break;
        }
      }
    }

    var profilePhoto = main.querySelector('.personnel-photo');
    if (profilePhoto) {
      var profileCard = profilePhoto.closest('.card-accent') || profilePhoto.closest('.rounded-xl');
      if (profileCard) profileCard.classList.add('hy-profile-card');
      var profileRow = profilePhoto.closest('[class*="sm:flex-row"]') || (profileCard && profileCard.firstElementChild);
      if (profileRow) profileRow.classList.add('hy-profile-row');
      if (profilePhoto.parentElement) profilePhoto.parentElement.classList.add('hy-profile-ident');
    }

    var cards = root.querySelectorAll('.rounded-xl');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.classList.contains('personnel-photo-frame')) {
        if (path.indexOf('/admin/personnel') >= 0 || path.indexOf('/member/profile') >= 0) card.classList.add('hy-photo-square');
        continue;
      }
      var txt = card.textContent || '';
      if (txt.indexOf('公安特警兜底处置力量') >= 0 && !card.querySelector('section')) {
        card.classList.add('hy-note');
        continue;
      }
      card.classList.add('hy-card');
      if (txt.indexOf('TOTAL') >= 0 && txt.indexOf('正式队员') >= 0) addAll(card, ['hy-kpi', 'hy-kpi-total']);
      if (txt.indexOf('AVG') >= 0 && txt.indexOf('全队均分') >= 0) addAll(card, ['hy-kpi', 'hy-kpi-avg']);
      if (txt.indexOf('ALERT') >= 0 && txt.indexOf('战力预警') >= 0) addAll(card, ['hy-kpi', 'hy-kpi-alert']);
    }

    var photoFrames = root.querySelectorAll('.personnel-photo-frame');
    if (path.indexOf('/admin/personnel') >= 0 || path.indexOf('/member/profile') >= 0) {
      for (var pf = 0; pf < photoFrames.length; pf++) photoFrames[pf].classList.add('hy-photo-square');
    }

    var sections = root.querySelectorAll('section');
    for (var j = 0; j < sections.length; j++) {
      var sec = sections[j];
      var stxt = sec.textContent || '';
      sec.classList.add('hy-card');
      if (stxt.indexOf('协作区分布态势') >= 0) sec.classList.add('hy-region');
      if (stxt.indexOf('在岗状态') >= 0 && stxt.indexOf('DUTY STATUS') >= 0) sec.classList.add('hy-status');
      if (stxt.indexOf('各岗位战力均分') >= 0) sec.classList.add('hy-position');
      if (stxt.indexOf('战力预警与复训名单') >= 0) sec.classList.add('hy-warning');
      if (stxt.indexOf('近期训练考核动态') >= 0) sec.classList.add('hy-recent');
      if (sec.classList.contains('hy-status')) {
        var inner = sec.querySelector('.mt-4.rounded-lg');
        if (inner) {
          inner.classList.add('hy-status-inner');
          var labels = inner.querySelectorAll('div');
          for (var m = 0; m < labels.length; m++) {
            if (labels[m].textContent.trim() === '在岗合计') labels[m].textContent = '在位合计';
          }
          var captions = inner.querySelectorAll('p');
          for (var q = 0; q < captions.length; q++) {
            if (captions[q].textContent.indexOf('在岗 + 出差 + 培训') >= 0) {
              captions[q].textContent = '在岗 + 出差 + 培训 = 在位合计';
              captions[q].classList.add('hy-status-caption');
            }
          }
        }
      }
    }

    var subcards = root.querySelectorAll('[class*="bg-background/40"], [class*="bg-card/60"]');
    for (var k = 0; k < subcards.length; k++) subcards[k].classList.add('hy-subcard');

    var nums = root.querySelectorAll('.hy-kpi span[class*="text-[28px]"], .hy-kpi span[class*="text-[32px]"]');
    for (var n = 0; n < nums.length; n++) nums[n].classList.add('hy-big');

    var navs = main.querySelectorAll('nav[aria-label="pagination"]');
    for (var p = 0; p < navs.length; p++) {
      var nav = navs[p];
      var footer = nav.parentElement;
      var info = footer ? footer.querySelector(':scope > span') : null;
      if (!info) continue;
      var match = info.textContent.match(/第\s*(\d+)\s*\/\s*(\d+)\s*页/);
      if (!match) continue;
      nav.classList.add('hy-pager');
      footer.classList.add('hy-pager-footer');
      var current = match[1];
      var total = match[2];
      var rest = info.textContent.replace(match[0], '').replace(/^[，,\s]+|[，,\s]+$/g, '').trim();
      if (rest) {
        if (info.textContent.trim() !== rest) info.textContent = rest;
        info.classList.add('hy-pager-info');
      }
      var links = nav.querySelectorAll('a[data-slot="pagination-link"]');
      var indexLink = null;
      for (var l = 0; l < links.length; l++) {
        var link = links[l];
        var aria = (link.getAttribute('aria-label') || '').toLowerCase();
        var isPrev = aria.indexOf('previous') >= 0 || aria.indexOf('上一页') >= 0;
        var isNext = aria.indexOf('next') >= 0 || aria.indexOf('下一页') >= 0;
        if (isPrev || isNext) {
          var label = isPrev ? '上一页' : '下一页';
          if (link.textContent.trim() !== label) link.textContent = label;
          link.classList.add('hy-pager-btn');
          link.classList.add(isPrev ? 'hy-pager-prev' : 'hy-pager-next');
          var disabled = link.getAttribute('aria-disabled') === 'true' || link.classList.contains('pointer-events-none');
          if (disabled) link.classList.add('hy-pager-disabled');
        } else if (!indexLink) {
          indexLink = link;
          var pageLabel = current && total ? current + ' / ' + total : link.textContent.trim();
          if (link.textContent.trim() !== pageLabel) link.textContent = pageLabel;
          link.classList.add('hy-pager-index');
        } else {
          link.classList.add('hy-pager-extra');
        }
      }
    }

    enforcePostLoginTarget();
    hideEditStatusField();
    unifyOutsideScopeBadges();
    styleCombatHero();
    styleProfileRadarLayout();
    centerReadinessBar();
    decorateDispatchStatus();
    styleDispatchList();
    injectTeamDutyCard();
    sizeTeamDutyCard();
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      try { decorate(); } catch (e) {}
    });
  }

  ensureStyle();
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();
  window.addEventListener('resize', function () { sizeTeamDutyCard(); });



  // 前端版本看门狗：页面长时间不关闭时，一旦服务器前端构建更新则自动刷新加载新版本
  var HY_UI_VERSION = "20261231j";
  try {
    window.__HY_UI_VERSION__ = HY_UI_VERSION;
    setInterval(function () {
      try {
        if (document.hidden) return;
        fetch("/assets/ui-version.json?t=" + Date.now(), { cache: "no-store" })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            if (j && j.version && j.version !== HY_UI_VERSION) {
              try { sessionStorage.setItem("hy_auto_reload_ver", j.version); } catch (e) {}
              location.reload();
            }
          })
          .catch(function () {});
      } catch (e) {}
    }, 15000);
  } catch (e) {}

})();

