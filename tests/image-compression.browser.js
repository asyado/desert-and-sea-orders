async page => {
 const context = await page.context().browser().newContext({viewport:{width:1100,height:1000},deviceScaleFactor:2});
 const tab = await context.newPage();
 await tab.goto('http://127.0.0.1:8765/dist/index.html');
 const comparisons = await tab.evaluate(async () => {
  const urls = new Set([...document.images].flatMap(i => [i.getAttribute('src'), ...i.getAttribute('srcset').split(',').map(s=>s.trim().split(/\s+/)[0])]));
  const results=[];
  const load=async url=>{const i=new Image();i.src=url;await i.decode();return i;};
  for (const url of urls) {
   const optimized=await load(url);
   let source=url.replace(/\.webp$/,'.png');
   if (url.endsWith('.webp')) {
    if (!(await fetch('../'+source,{method:'HEAD'})).ok) source=url.replace(/\.webp$/,'.jpg');
   } else source=url;
   const original=await load('../'+source);
   if(original.naturalWidth!==optimized.naturalWidth||original.naturalHeight!==optimized.naturalHeight)throw new Error('Changed image dimensions: '+url);
   if(source.endsWith('.png')&&url.endsWith('.webp')){
    const pixels=i=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(i,0,0);return ctx.getImageData(0,0,c.width,c.height).data;};
    const a=pixels(original),b=pixels(optimized);let alpha=0;
    for(let n=3;n<a.length;n+=4)alpha=Math.max(alpha,Math.abs(a[n]-b[n]));
    if(alpha>2)throw new Error('Changed transparency: '+url+' '+alpha);
   }
   results.push({url,width:optimized.naturalWidth,height:optimized.naturalHeight});
  }
  return results;
 });
 const samples=['desert-sea-cups-branded.png','responsive/coffee-beans-640.jpg','responsive/desert-sea-hero-branded-640.jpg','responsive/illustrated-map-v3-640.jpg'];
 await tab.setContent('<html><head><style>body{margin:16px;background:#f3ecdf;font:16px Arial}.pair{display:flex;gap:20px;margin-bottom:24px}figure{margin:0;width:500px}img{width:500px;height:340px;object-fit:contain}figcaption{padding:8px}</style></head><body>'+samples.map(s=>'<div class="pair">'+[false,true].map(after=>'<figure><figcaption>'+s+' '+(after?'WebP':'Original')+'</figcaption><img src="http://127.0.0.1:8765/'+(after?'dist/':'')+'assets/images/'+(after?s.replace(/\.(png|jpg)$/,'.webp'):s)+'"></figure>').join('')+'</div>').join('')+'</body></html>');
 await tab.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
 await tab.screenshot({path:'.playwright-cli/compression-comparison.png',fullPage:true,scale:'css'});
 await context.close();
 return {candidates:comparisons.length,dimensions:'unchanged',alpha:'within 2/255',comparisons};
}
