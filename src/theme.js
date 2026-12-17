function refreshTheme(){
 const dark=document.documentElement.dataset.theme==='dark'
 const b=$('#theme')
 b.dataset.tip=dark?'ライトモード':'ダークモード'
 b.setAttribute('aria-label',b.dataset.tip+'に切り替え')
 b.setAttribute('aria-pressed',String(dark))
 const glyph=dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>':'<path d="M20.6 14.2A9 9 0 0 1 9.8 3.4a9 9 0 1 0 10.8 10.8Z"/>'
 b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">'+glyph+'</svg>'
 ink=dark?'#d3d9ed':'#202535'
 paper=dark?'#111521':'#f8f9fc'
 purple=dark?'#b8a4ff':'#7154eb'
 darkUI=dark
}
function toggleTheme(){
 const theme=darkUI?'light':'dark'
 document.documentElement.dataset.theme=theme
 try{localStorage.setItem('spider-theme',theme)}catch{}
 refreshTheme();render()
}
refreshTheme()
