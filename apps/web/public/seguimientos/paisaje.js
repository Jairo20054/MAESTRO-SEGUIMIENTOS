// A small, deterministic Andean landscape. Only the background is decorative.
function mountains(c){
  const w=1500,h=330,ctx=c.getContext('2d')
  c.width=w;c.height=h
  let seed=303
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const sky=ctx.createLinearGradient(0,0,0,h)
  ;['#708dab','#f2c994','#f6ae76'].forEach((v,i)=>sky.addColorStop(i/2,v))
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#fffae2';ctx.beginPath();ctx.arc(1112,108,54,0,Math.PI*2);ctx.fill()
  for(let i=0;i<23;i++){
    ctx.fillStyle='rgba(255,248,212,.21)';ctx.beginPath();ctx.ellipse(rand()*w,rand()*175,rand()*170,rand()*3,0,0,Math.PI*2);ctx.fill()
  }
  function ridge(color,points,trees){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,h)
    let noise=0
    for(let x=0;x<w;x++){
      const t=x/w*(points.length-1),i=Math.floor(t)
      noise=noise*.94+(rand()-.5)*3.4
      const y=points[i]+(points[i+1]-points[i])*(t-i)+noise+Math.sin(x/13)*2.3
      ctx.lineTo(x,y)
      if(trees&&rand()<.24){
        let t=rand()*trees
        ctx.lineTo(x+1,y-t);ctx.lineTo(x+3,y)
      }
    }
    ctx.lineTo(w,h);ctx.closePath();ctx.fill()
  }
  ridge('#bbb1a5',[150,150,170,140,112,148,98,144,112,160,95,100,55])
  ridge('#8997a4',[70,120,80,106,82,130,142,180,146,178,135,120,94])
  ridge('#657e96',[130,130,150,130,100,89,124,137,181,198,233,263,280])
  ridge('#42617b',[280,260,300,280,260,250,290,255,239,213,183,152,122],7)
  ridge('#2e4d67',[125,112,91,105,106,130,112,160,195,240,264,304,330],9)
  ridge('#1b364e',[320,340,360,375,365,350,340,335,330,308,272,237,188],18)
  ctx.strokeStyle='#2a4357';ctx.lineWidth=2
  for(const [x,y,s] of [[928,82,12],[954,58,8],[973,89,6]]){
    ctx.beginPath();ctx.moveTo(x-s,y-s*.4);ctx.quadraticCurveTo(x-3,y-s*.42,x,y+2);ctx.quadraticCurveTo(x+4,y-s*.67,x+s,y-s*.7);ctx.stroke()
  }
  const im=ctx.getImageData(0,0,w,h)
  for(let i=0;i<im.data.length;i+=4){let n=(rand()-.5)*11;for(let j=0;j<3;j++)im.data[i+j]+=n}
  ctx.putImageData(im,0,0)
}

