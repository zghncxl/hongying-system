import{c as t,u as e}from"./api.interface-FRqFYcJJ.js";
function n(e){let n={};for(let r of t)n[r]=e[r].score;return n}
function r(n){
  let r=t.map(e=>n[e].score);
  return {
    backgroundColor:"transparent",
    tooltip:{show:!1},
    radar:{
      indicator:t.map(t=>({name:e[t],max:100})),
      shape:"polygon",
      splitNumber:5,
      startAngle:90,
      center:["50%","51%"],
      radius:"65%",
      axisName:{show:!0,rotate:0,color:"#c7d0dc",fontSize:12,fontWeight:500,lineHeight:16},
      axisNameGap:12,
      splitLine:{lineStyle:{color:"rgba(188,202,220,0.20)",width:1}},
      splitArea:{areaStyle:{color:["rgba(128,140,155,0.06)","rgba(132,145,160,0.10)","rgba(138,151,166,0.14)","rgba(145,158,173,0.18)","rgba(152,165,180,0.23)"]}},
      axisLine:{lineStyle:{color:"rgba(177,191,209,0.24)",width:1}}
    },
    series:[{
      type:"radar",
      name:"五维战力",
      symbol:"circle",
      symbolSize:9,
      data:[{value:r,name:"五维战力"}],
      lineStyle:{color:"#e8a365",width:2.2,shadowBlur:6,shadowColor:"rgba(232,163,101,0.55)"},
      areaStyle:{color:{type:"radial",x:0.5,y:0.5,r:0.7,colorStops:[{offset:0,color:"rgba(231,151,88,0.03)"},{offset:0.72,color:"rgba(218,135,71,0.13)"},{offset:1,color:"rgba(222,142,82,0.28)"}]}},
      itemStyle:{color:"#f4a95f",borderColor:"#ffe1bd",borderWidth:1.5,shadowBlur:10,shadowColor:"rgba(243,166,90,0.85)"}
    }]
  }
}
export{n,r as t};
