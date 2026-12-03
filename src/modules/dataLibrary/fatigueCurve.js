export const emptyFatigueCurve = () => ({code:"",name:"",source:"",referenceElasticModulus:null,maxTemperature:null,points:[]});
// 图形只展示维护值，插值和温度修正由后端执行，空值保留为断点。
export function fatigueChart(points) {
  const sorted = (Array.isArray(points) ? points : []).filter(p => p && Number(p.cycles)>0).slice().sort((a,b) => Number(a.cycles)-Number(b.cycles));
  const valid = sorted.filter(p => p.stressAmplitude != null && p.stressAmplitude !== "" && Number.isFinite(Number(p.stressAmplitude)) && Number(p.stressAmplitude)>0);
  if (!valid.length) return {paths:[],points:[],xTicks:[],yTicks:[]};
  const minY = Math.floor(Math.log10(Math.min(...valid.map(p => Number(p.stressAmplitude)))));
  const maxY = Math.max(minY+1,Math.ceil(Math.log10(Math.max(...valid.map(p => Number(p.stressAmplitude))))));
  const x = n => 72+(Math.log10(Number(n))-1)/10*803;
  const y = sa => 270-(Math.log10(Number(sa))-minY)/(maxY-minY)*250;
  const paths = []; let current = [];
  sorted.forEach(p => {
    if (p.stressAmplitude == null || p.stressAmplitude === "" || Number(p.stressAmplitude)<=0 || !Number.isFinite(Number(p.stressAmplitude))) {
      if (current.length) paths.push(current.join(" ")); current=[];
    } else current.push(x(p.cycles)+","+y(p.stressAmplitude));
  });
  if (current.length) paths.push(current.join(" "));
  return {paths, points:valid.map(p => ({x:x(p.cycles),y:y(p.stressAmplitude),n:p.cycles,sa:p.stressAmplitude})),
    xTicks:Array.from({length:11},(_,i) => ({value:i+1,label:"10^"+(i+1),x:x(Math.pow(10,i+1))})),
    yTicks:Array.from({length:maxY-minY+1},(_,i) => ({value:minY+i,label:"10^"+(minY+i),y:y(Math.pow(10,minY+i))}))};
}
