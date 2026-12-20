/* 복소수 진단 학부모 리포트 — 데이터(JSON)를 받아 화면을 그려요. 로그인 페이지에서도 같은 함수를 쓰면 돼요.
   renderReport(rootEl, {PROB, TYPES, ST, AVG, TIMG}) */
(function(){
var TS={1:'① 뜻·사칙연산',2:'② 켤레복소수',3:'③ 음수의 제곱근',4:'④ i 의 거듭제곱',5:'⑤ 실수·허수 조건',6:'⑥ 허근·ω'};
var TSHORT={1:'뜻·연산',2:'켤레',3:'음수 제곱근',4:'i 주기',5:'조건',6:'허근·ω'};
var LV={'하':'기초','중':'중','상':'상'};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function pct(a,b){return b?Math.round(a/b*100):0}
function st(got,pts){return got>=pts?'o':(got<=0?'x':'t')}
var ICON={o:'<i class="pi o"></i>',t:'<i class="pi t"></i>',x:'<i class="pi x"></i>'};
function bar(label,got,max,avgPct,cls){var p=pct(got,max);return '<div class="bar"><div>'+label+'</div><div class="t"><div class="f '+(cls||'')+'" style="width:'+p+'%"></div>'+(avgPct!=null?'<div class="av" style="left:calc('+avgPct+'% - 1px)"></div>':'')+'</div><div class="v">'+got+' / '+max+'</div></div>'}
function radar(vals,avg){
 var cx=150,cy=140,R=100,n=6,pts=[],apts=[],grid='',lab='';
 function P(i,r){var a=-Math.PI/2+i*2*Math.PI/n;return [cx+r*Math.cos(a),cy+r*Math.sin(a)]}
 [.25,.5,.75,1].forEach(function(g){var s=[];for(var i=0;i<n;i++){var p=P(i,R*g);s.push(p[0].toFixed(1)+','+p[1].toFixed(1))}grid+='<polygon points="'+s.join(' ')+'" fill="none" stroke="#cfc7a3" stroke-width="1"/>'});
 for(var i=0;i<n;i++){var e=P(i,R);grid+='<line x1="'+cx+'" y1="'+cy+'" x2="'+e[0]+'" y2="'+e[1]+'" stroke="#cfc7a3"/>';var l=P(i,R+22);lab+='<text x="'+l[0]+'" y="'+l[1]+'" font-size="11" font-weight="900" text-anchor="middle" dominant-baseline="middle">'+TSHORT[i+1]+'</text>';var q=P(i,R*vals[i]/100);pts.push(q[0].toFixed(1)+','+q[1].toFixed(1));if(avg){var a=P(i,R*avg[i]/100);apts.push(a[0].toFixed(1)+','+a[1].toFixed(1))}}
 var dots=vals.map(function(v,i){var q=P(i,R*v/100);return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="4" fill="#111"/>'+'<text x="'+q[0]+'" y="'+(q[1]-9)+'" font-size="10" font-weight="900" text-anchor="middle" fill="#D4402A">'+v+'</text>'}).join('');
 return '<svg viewBox="0 0 300 290" style="width:100%;max-width:340px;display:block;margin:0 auto">'+grid+(avg?'<polygon points="'+apts.join(' ')+'" fill="rgba(212,64,42,.08)" stroke="#D4402A" stroke-dasharray="4 3" stroke-width="1.6"/>':'')+'<polygon points="'+pts.join(' ')+'" fill="rgba(255,201,20,.55)" stroke="#111" stroke-width="2.4"/>'+dots+lab+'</svg>'}

window.renderReport=function(root,D){
 var SN=0,PROB=D.PROB,ST=D.ST,AV=D.AVG,TIMG=D.TIMG,sc=ST.scores,es=ST.essay||{};
 var byN={};PROB.forEach(function(p){byN[p.n]=p});
 var tot=0,max=0,lv={'하':[0,0],'중':[0,0],'상':[0,0]},ty={};
 PROB.forEach(function(p){var g=+sc[p.n]||0;tot+=g;max+=p.pts;lv[p.lv][0]+=g;lv[p.lv][1]+=p.pts;(ty[p.t]=ty[p.t]||[0,0]);ty[p.t][0]+=g;ty[p.t][1]+=p.pts});
 var tv=[1,2,3,4,5,6].map(function(t){return ty[t]?pct(ty[t][0],ty[t][1]):0});
 var strong=[],weak=[];[1,2,3,4,5,6].forEach(function(t){if(!ty[t])return;(pct(ty[t][0],ty[t][1])>=80?strong:(pct(ty[t][0],ty[t][1])<60?weak:[])).push(t)});
 // 첨삭 통계
 var marks=0,rubs=0,lines=0;Object.keys(es).forEach(function(n){var e=es[n];marks+=(e.marks||[]).length;rubs+=byN[n].rub.length;lines+=(e.marks||[]).filter(function(m){return m.k!=='n'}).length});
 var h='';
 // 1 히어로
 h+='<div class="hero">'+(TIMG?'<div class="tp"><img src="'+TIMG+'" alt=""></div>':'')+'<div class="eb">MATHY YURI · 분당미래탐구</div><h1>복소수 <em>진단 리포트</em></h1><div class="who">'+esc(ST.name)+' 학생'+(ST.school?' · '+esc(ST.school):'')+(ST.grade?' · '+esc(ST.grade):'')+'</div><div class="meta">'+esc(ST.date||'')+' 복소수 무료특강 진단평가 · 담당 전유리 선생님</div></div>';
 h+='<div class="sec"><div class="tcm"><div class="t">'+esc(ST.name)+' 학부모님께</div>'+esc(ST.headline||'')+'</div></div>';
 // 2 한눈에
 h+='<div class="sec"><h2><span class="n">'+(++SN)+'</span>한눈에 보기</h2><p class="lead">분당 학교 기출을 바탕으로 만든 서술형 10문항(100점)의 결과예요.</p><div class="kpis"><div class="kpi y"><b>'+tot+'</b><span>총점 / '+max+'</span></div>'+['하','중','상'].map(function(k){return '<div class="kpi"><b>'+pct(lv[k][0],lv[k][1])+'%</b><span>'+LV[k]+' '+lv[k][0]+'/'+lv[k][1]+'</span></div>'}).join('')+'</div>';
 if(ST.summary_line)h+='<div class="call y" style="margin-top:12px"><b>한 줄 진단</b> '+esc(ST.summary_line)+'</div>';
 h+='<div class="audit"><div><b>10</b><span>채점한 문항</span></div><div><b>'+Object.keys(es).length+'</b><span>서술형 정밀 첨삭</span></div><div><b>'+rubs+'</b><span>채점 포인트</span></div><div><b>'+marks+'</b><span>손글씨 첨삭 표시</span></div></div></div>';
 // 3 난이도·영역
 h+='<div class="sec"><h2><span class="n">'+(++SN)+'</span>난이도별 · 영역별 점수</h2><p class="lead">'+(AV?'<span style="color:#D4402A;font-weight:900">빨간 선</span>은 이번 특강 참석 학생 평균이에요.':'점수를 비율(%)로 환산했어요.')+'</p><div class="card"><b style="font-size:14px">난이도별</b>';
 ['하','중','상'].forEach(function(k){h+=bar(LV[k],lv[k][0],lv[k][1],AV&&AV.lv?AV.lv[k]:null,k==='상'?'y':'')});
 h+='</div><div class="card"><b style="font-size:14px">영역별 (복소수 6유형)</b>'+radar(tv,AV&&AV.ty?AV.ty:null)+'<div style="margin-top:6px">';
 [1,2,3,4,5,6].forEach(function(t){if(ty[t])h+=bar(TSHORT[t],ty[t][0],ty[t][1],AV&&AV.ty?AV.ty[t-1]:null,'')});
 h+='</div>'+(AV?'<div class="legend"><i></i>이번 특강 참석 학생 평균 (개인 정보 없이 평균만)</div>':'')+'</div>';
 if(strong.length||weak.length)h+='<div class="call y"><b>강점</b> '+(strong.length?strong.map(function(t){return TS[t]}).join(', ')+' 영역이 탄탄해요.':'아직 80% 이상인 영역은 없어요.')+'<br><b>보완</b> '+(weak.length?weak.map(function(t){return TS[t]}).join(', ')+' 영역을 우선 보완하면 점수가 가장 많이 올라요.':'60% 미만인 영역은 없어요.')+'</div>';
 h+='</div>';
 // 6 OX
 if(ST.ox&&ST.ox.items){var o=ST.ox,tg={},ar={};o.items.forEach(function(it){(tg[it.tag]=tg[it.tag]||[0,0]);tg[it.tag][1]++;if(it.ok)tg[it.tag][0]++;(ar[it.g]=ar[it.g]||[0,0]);ar[it.g][1]++;if(it.ok)ar[it.g][0]++});
  var okF=0,okB=0;o.items.forEach(function(it){if(it.ok){if(it.no<=20)okF++;else okB++}});
  h+='<div class="sec"><h2><span class="n">'+(++SN)+'</span>개념 OX 점검</h2><p class="lead">앞 20문항은 수업 중 함께, 뒤 20문항(TEST)은 혼자 풀었어요. 문제 번호의 <b>빨간 동그라미</b>는 맞은 문항, <b>빨간 사선(/)</b>은 틀린 문항이에요. 틀린 문항은 이유까지 적어 두었어요.</p>';
  h+='<div class="card oxsum"><div class="oxk"><span><b>'+(okF+okB)+'</b>/40</span><i>전체</i></div><div class="oxk"><span><b>'+okF+'</b>/20</span><i>앞 20 (함께)</i></div><div class="oxk"><span><b>'+okB+'</b>/20</span><i>뒤 20 (TEST)</i></div></div>';
  h+='<div class="card"><b style="font-size:14px">영역별 정답률</b>';
  [1,2,3,4,5,6].forEach(function(g){if(ar[g])h+=bar(TSHORT[g],ar[g][0],ar[g][1],null,'')});h+='</div><div class="card"><b style="font-size:14px">함정 유형별 정답률</b>';
  Object.keys(tg).forEach(function(k){h+=bar(k,tg[k][0],tg[k][1],null,'y')});h+='</div>';
  h+='<div class="card oxl"><b style="font-size:14px">전체 문항 확인</b><div class="oxleg"><span><i class="rc">1</i> 맞았어요</span><span><i class="rs">1</i> 틀렸어요</span><span class="cf">헷갈림 체크</span></div>';
  var lastg=0;
  o.items.forEach(function(it){
   if(it.g!==lastg){h+='<div class="oxg">'+TS[it.g]+'</div>';lastg=it.g}
   if(it.no===21&&false){}
   var mine=it.mine==='-'?'<span class="blank">미응답</span>':'내 답 <b>'+it.mine+'</b>';
   h+='<div class="oxr '+(it.ok?'ok':'no')+'"><div class="oxn"><i class="'+(it.ok?'rc':'rs')+'">'+it.no+'</i></div><div class="oxb"><div class="oxq">'+it.q+'</div><div class="oxm">'+mine+' · 정답 <b>'+it.ans+'</b>'+(it.conf?' <span class="cf">헷갈림 체크</span>':'')+'</div>'+(it.ok?'':'<div class="oxw"><b>이유</b> '+it.why+'</div>')+'</div></div>'});
  h+='</div>'+(o.note?'<div class="call y"><b>선생님 메모</b> '+esc(o.note)+'</div>':'')+'</div>'}
 // 4 문항별
 h+='<div class="sec"><h2><span class="n">'+(++SN)+'</span>문항별 결과</h2><p class="lead">각 문항 줄의 <b>“눌러서 보기”</b>를 누르면 문제·정답·풀이 가이드·감점 이유가 열려요. 틀린 문항은 <b>이렇게 풀면 돼요</b> 가이드를 붙였어요.</p>';
 PROB.forEach(function(p){var g=+sc[p.n]||0,s=st(g,p.pts),guide=(s!=='o'&&p.guide)?'<h4>이렇게 풀면 돼요</h4><ol>'+p.guide.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ol>':'';
  var lost=(ST.lost&&ST.lost[p.n])||'';
  h+='<details class="qrow"'+(lost&&s!=='o'?' open':'')+'><summary><span class="no">'+p.n+'</span><span><span class="chip k">'+LV[p.lv]+'</span><span class="chip">'+TSHORT[p.t]+'</span>'+(p.essay?'<span class="chip w">★서술</span>':'')+'</span><span class="sc">'+g+'/'+p.pts+'</span><span class="st">'+ICON[s]+'</span><span class="more"><b class="m1">눌러서 보기 ▾</b><b class="m2">접기 ▴</b></span></summary><div class="bd">'+(lost&&s!=='o'?'<div class="lostbox"><b>'+(g<=0?'0점이 된 이유':'감점된 이유 (−'+(p.pts-g)+'점)')+'</b>'+esc(lost)+'</div>':'')+'<div style="font-size:11px;color:#6b5f33;font-weight:700">'+esc(p.srcLabel)+'</div><div style="margin:6px 0">'+p.stem+'</div><h4>정답</h4><div>\\('+p.ans+'\\)</div>'+(ST.answers&&ST.answers[p.n]?'<h4>'+esc(ST.name)+' 학생의 답</h4><div>'+esc(ST.answers[p.n])+'</div>':'')+(s!=='o'&&p.trap?'<h4>자주 틀리는 곳</h4><div style="color:#D4402A">'+p.trap+'</div>':'')+guide+'</div></details>'});
 h+='</div>';
 // 5 서술형
 var ek=Object.keys(es).map(Number).sort(function(a,b){return a-b});
 if(ek.length){h+='<div class="sec"><h2><span class="n">'+(++SN)+'</span>서술형 정밀 첨삭</h2><p class="lead">풀이 과정을 한 줄씩 보고, 점수가 어디서 얻어지고 어디서 새는지 표시했어요. (○ 잘한 줄 · △ 아까운 줄 · ✕ 틀린 줄)</p>';
  ek.forEach(function(n){var p=byN[n],e=es[n],g=+sc[n]||0,s=st(g,p.pts),ms=e.marks||[];
   h+='<div class="ess"><div class="eh"><span class="no">'+n+'</span><span><b>'+LV[p.lv]+' · '+TSHORT[p.t]+'</b><br><span style="font-size:11px;color:#e9dfae">'+esc(p.srcLabel)+'</span></span><span class="sc">'+g+' / '+p.pts+'점</span></div><div class="eb2"><div class="stem">'+p.stem+'</div>';
   if(e.img){h+='<div class="cap"><img src="'+e.img+'" alt="학생 풀이">';ms.forEach(function(m,i){var k=m.k||'n';if(k!=='n')h+='<div class="mk '+k+'" style="left:'+m.x+'%;top:'+m.y+'%">'+(i+1)+'</div>';if(m.c&&m.over)h+='<div class="cm '+(m.side==='l'?'l':'')+'" style="left:'+m.ox+'%;top:'+m.oy+'%">'+esc(m.c)+'</div>'});h+='</div>'}
   var WORD={o:'잘한 줄',t:'아까운 줄',x:'오류',n:'메모'};
   if(ms.length){h+='<ul class="cmlist">';ms.forEach(function(m,i){var k=m.k||'n';h+='<li><span class="b '+k+'">'+(i+1)+'</span><span><b style="font-size:11px;color:'+({o:'#1f7a4f',t:'#8a5600',x:'#D4402A',n:'#D4402A'}[k])+'">'+WORD[k]+'</b> '+esc(m.c||'')+(m.d?'<br><span style="color:#6b5f33">'+esc(m.d)+'</span>':'')+'</span></li>'});h+='</ul>'}
   var rg=e.rubric_got||[];h+='<div class="rub"><b style="font-size:13px">점수 구성 (채점 기준표)</b>';p.rub.forEach(function(r,i){var gg=+rg[i]||0,cls=gg>=r[1]?'':(gg<=0?' zero':' part');h+='<div class="r'+cls+'"><div class="lab">'+r[0]+'</div><div class="p">'+gg+' / '+r[1]+'</div><div class="m"><i style="width:'+pct(gg,r[1])+'%"></i></div></div>'});h+='</div>';
   if(e.final_ok&&g<p.pts)h+='<div class="call r"><b>답은 맞았지만 '+(p.pts-g)+'점이 빠졌어요</b><br>'+esc(e.alt||'과정의 근거가 빠지면 서술형에서는 점수가 인정되지 않아요. 학교 시험에서도 같은 기준으로 채점돼요.')+'</div>';
   else if(e.final_ok===false&&g>0)h+='<div class="call y"><b>답은 달라도 과정 점수를 챙겼어요</b><br>'+esc(e.alt||'끝까지 풀이를 쓴 덕분에 부분 점수를 받았어요. 서술형은 이렇게 과정이 점수가 돼요.')+'</div>';
   if(e.key)h+='<div class="call y"><b>점수가 갈린 곳</b><br>'+esc(e.key)+'</div>';
   if(e.cause)h+='<div style="margin-top:8px"><span class="chip r">오류 원인</span>'+esc(e.cause)+'</div>';
   if(e.prescription)h+='<div style="margin-top:8px"><span class="chip g">한 줄 처방</span>'+esc(e.prescription)+'</div>';
   h+='<details class="mo"><summary>이렇게 쓰면 만점이에요 (모범 서술)</summary><ol style="margin:8px 0 0;padding-left:20px">'+p.sol.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ol></details></div></div>'});
  h+='</div>'}
 // 7 총평·처방
 var T=ST.teacher||{};
 h+='<div class="sec"><h2><span class="n">'+(++SN)+'</span>선생님 총평 · 처방</h2><div class="tcm"><div class="t">전유리 선생님의 총평</div>'+esc(T.summary||'')+(T.good&&T.good.length?'<ul>'+T.good.map(function(x){return '<li><b>잘한 점</b> '+esc(x)+'</li>'}).join('')+'</ul>':'')+'</div>';
 if(T.todo&&T.todo.length){h+='<div class="pres" style="margin-top:12px">'+T.todo.map(function(x,i){return '<div class="p"><span class="k">'+(i+1)+'</span><div><b>'+esc(x.t)+'</b><span>'+esc(x.d)+'</span></div></div>'}).join('')+'</div>'}
 h+='<p class="note">※ 처방과 예상은 이번 진단평가 한 번의 결과를 바탕으로 한 선생님의 판단이에요. 실제 성적을 약속하는 것이 아니라, 무엇부터 하면 좋은지 알려 드리는 안내입니다.</p></div>';
 // 전체 총평 (참석 학생 전체의 평균·경향. 개인 정보 없음)
 var C=D.CLASS;
 if(C){h+='<div class="sec"><h2><span class="n">'+(++SN)+'</span>이번 특강 전체 총평</h2><p class="lead">12/20 복소수 무료특강에 함께한 <b>'+C.n+'명</b> 전체의 결과예요. 이름 없이 평균과 경향만 담았어요.</p>'
  +'<div class="kpis" style="grid-template-columns:repeat(3,1fr)"><div class="kpi y"><b>'+C.n+'</b><span>참석 학생</span></div><div class="kpi"><b>'+C.avg_total+'</b><span>진단 평균 / 100</span></div><div class="kpi"><b>'+C.avg_ox+'</b><span>OX 평균 / 40</span></div></div>'
  +'<div class="card"><b style="font-size:14px">문항별 · 우리 아이와 전체 평균</b><p style="margin:4px 0 8px;font-size:12px;color:#6b5f33">막대는 우리 아이, <span style="color:#D4402A;font-weight:900">빨간 선</span>은 전체 평균이에요.</p>'
  +PROB.map(function(p){return bar(p.n+'번 · '+LV[p.lv],+sc[p.n]||0,p.pts,C.rate&&C.rate[p.n]!=null?C.rate[p.n]:null,p.lv==='상'?'y':'')}).join('')+'</div>';
  if(C.summary)h+='<div class="tcm"><div class="t">전유리 선생님의 전체 총평</div>'+esc(C.summary)+'</div>';
  if(C.points&&C.points.length)h+='<div class="pres" style="margin-top:12px">'+C.points.map(function(x,i){return '<div class="p"><span class="k">'+(i+1)+'</span><div><b>'+esc(x.t)+'</b><span>'+esc(x.d)+'</span></div></div>'}).join('')+'</div>';
  h+='</div>'}
 // 8 소개
 h+='<div class="sec"><div class="intro gsm"><b>MATHY YURI 수업이 궁금하시다면?</b><p>공수내모는 학교 시험과 같은 구조의 <b>공통수학 내신 동형 모의고사</b>를 직접 풀어 보는 실전반이에요. 오늘 리포트처럼 서술형은 줄마다 첨삭해 드립니다.</p><ul><li>분당 학교 기출을 바탕으로 만든 동형 모의고사</li><li>서술형 줄별 첨삭 + 오답 원인 분석</li><li>회차마다 개인별 성적표</li></ul><a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:12px" href="'+(D.GSM_URL||'gsm_intro.html')+'" target="_blank" rel="noopener" id="cx_gsm">공수내모반 자세히 보기 →</a></div></div>';
 // 9 후기 폼
 h+='<div class="sec"><h2><span class="n">'+(++SN)+'</span>학부모님 후기 · 다음 특강</h2><p class="lead">짧게라도 남겨 주시면 다음 특강과 수업을 준비하는 데 큰 도움이 돼요.</p><div class="card form" id="cxfm">'
 +'<label class="q">이번 진단 리포트, 얼마나 만족하시나요?</label><div class="stars" data-k="sat"></div>'
 +'<label class="q">항목별로 알려 주세요</label>'+[['view','결과를 이해하기 쉬웠어요'],['eval','첨삭이 꼼꼼하고 도움이 됐어요'],['next','이런 피드백을 계속 받고 싶어요']].map(function(x){return '<div class="sub"><div>'+x[1]+'</div><div class="stars" data-k="'+x[0]+'" style="gap:2px"></div></div>'}).join('')
 +'<label class="q">다음 특강이 열린다면, 어떤 부분이었으면 좋겠나요? (여러 개 가능)</label><div class="opt">'+['수와 식 · 다항식','방정식과 부등식','경우의 수 · 행렬','도형의 방정식','집합과 명제','함수와 그래프','공통수학 내신 서술형'].map(function(x){return '<label><input type="checkbox" name="topic" value="'+x+'">'+x+'</label>'}).join('')+'</div><input type="text" id="cx_topic2" placeholder="그 외 원하시는 부분이 있다면 적어 주세요" style="margin-top:8px">'
 +'<label class="q">MATHY YURI 공수내모가 <b>공통수학 내신 동형 모의고사</b>를 직접 풀어 보는 실전반이라는 것, 알고 계셨나요?</label><div class="opt"><label><input type="radio" name="know" value="알고있었어요">이미 알고 있었어요</label><label><input type="radio" name="know" value="처음알았어요">오늘 처음 알았어요</label><label><input type="radio" name="know" value="자세히모름">들어는 봤는데 자세히는 몰라요</label><label><input type="radio" name="know" value="더알고싶어요">더 알고 싶어요</label></div>'
 +'<label class="q">후기를 남겨 주세요</label><textarea id="cx_review" placeholder="리포트를 보시고 느끼신 점, 아이에게 필요하다고 느낀 점 등을 자유롭게 적어 주세요."></textarea>'
 +'<label class="q">상담을 원하시나요?</label><div class="opt"><label><input type="radio" name="cs" value="원해요">상담 받고 싶어요</label><label><input type="radio" name="cs" value="나중에">나중에 필요하면 연락드릴게요</label></div>'
 +'<button class="btn" id="cx_send">후기 보내기</button><div class="note" id="cx_msg">※ 남겨 주신 내용은 선생님만 볼 수 있어요.</div></div></div>'
 +'<div class="foot">MATHY YURI · 분당미래탐구 · 031-711-1222<br>이 리포트는 '+esc(ST.name)+' 학생 가족만 볼 수 있어요. 다른 분께 전달하지 말아 주세요.</div>';
 root.innerHTML='<div class="wrap">'+h+'</div>';
 // 별점
 var val={};root.querySelectorAll('.stars').forEach(function(box){var k=box.dataset.k;for(var i=1;i<=5;i++){(function(i){var b=document.createElement('button');b.type='button';b.textContent='★';b.onclick=function(){val[k]=i;[].forEach.call(box.children,function(c,j){c.classList.toggle('on',j<i)})};box.appendChild(b)})(i)}});
 var send=root.querySelector('#cx_send'),msg=root.querySelector('#cx_msg');
 send.onclick=function(){var d={name:ST.name,sat:val.sat||null,view:val.view||null,eval:val.eval||null,next:val.next||null,topics:[].map.call(root.querySelectorAll('input[name=topic]:checked'),function(x){return x.value}),topic_etc:root.querySelector('#cx_topic2').value,review:root.querySelector('#cx_review').value,counsel:(root.querySelector('input[name=cs]:checked')||{}).value||null,know:(root.querySelector('input[name=know]:checked')||{}).value||null,at:new Date().toISOString()};
  if(!d.sat){msg.textContent='전체 만족도 별점을 눌러 주세요.';msg.style.color='#D4402A';return}
  send.disabled=true;var done=function(ok,t){msg.textContent=t;msg.style.color=ok?'#1f7a4f':'#D4402A';send.disabled=false;if(ok)send.textContent='보냈어요. 감사합니다 ♥'};
  if(typeof window.CXR_SAVE==='function'){Promise.resolve(window.CXR_SAVE(d)).then(function(){done(true,'후기가 전달되었어요. 정말 감사합니다.')},function(){done(false,'전송에 실패했어요. 잠시 뒤 다시 눌러 주세요.')})}
  else{try{localStorage.setItem('cxr_fb_'+ST.name,JSON.stringify(d))}catch(_){}done(true,'(미리보기) 이 기기에만 임시 저장됐어요. 실제 서버 연결 전이에요.')}};
 if(window.renderMathInElement)renderMathInElement(root,{delimiters:[{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false}],throwOnError:false});
};
})();
