/* Controlled offline research hosts: no application data or external content. */
(function (g) {
  "use strict";
  const photo = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="220" viewBox="0 0 480 220"><rect width="480" height="220" fill="#c6d9d8"/><path d="M0 124 98 67 160 102 234 39 323 96 397 56 480 103V220H0Z" fill="#729591"/><path d="m0 169 134-55 121 47 108-34 117 33v60H0Z" fill="#476b62"/><path d="M0 202C154 132 185 205 318 178S420 174 480 193" fill="none" stroke="#ecdc9e" stroke-width="7"/><circle cx="397" cy="38" r="19" fill="#efd88f"/><path d="M24 185h27m-13-12v24m362-48h41m-20-13v26" stroke="#f5f6ea" stroke-width="2"/></svg>');
  const item=(id, name, type, purpose, operation, conditions, caution, state, related=[])=>Object.freeze({
    id,name,type,purpose,operation,how:operation,attributes:{source:"synthetic host"},conditions,caution,state,related,version:"acw-host/0.1",evidence:"指定の研究ホストに埋め込んだ合成メタデータ。外部の分析結果ではありません。",
    beginner:purpose+" "+operation,detail:conditions+" "+caution,developer:id+" / acw-host/0.1 / "+type
  });
  const hostRegistry = [
    item("note-body","閲覧メモ","文書","本文・脚注を拡大して読みます。","レンズを文字の中央に置きます。","改稿テストで文面が変わります。","内容は合成です。","表示中",["note-table"]),
    item("note-table","観察表","表","表示条件の違いを比較します。","罫線と文字を外周へ移してみます。","PC幅／携帯幅のどちらでも閲覧できます。","数字は教材値です。","参照",["note-body"]),
    item("atlas-image","地形図版","画像","線や目印の拡大を確認します。","十字の上にレンズを置きます。","同梱の合成SVG画像です。","実在地・実史料ではありません。","表示中",["atlas-date"]),
    item("atlas-date","掲載順序","時系列","記録の順序を見比べます。","行を選ぶと例の位置を確認できます。","日付は合成教材です。","史実の証拠ではありません。","参照",["atlas-image"]),
    item("math-expression","関数式","数式","表示中の式を読みます。","式と曲線の近くで倍率を変更します。","グラフの切替で式と曲線が更新されます。","実測グラフではありません。","表示中",["math-plot"]),
    item("math-plot","関数グラフ","インラインSVG","格子と曲線の見え方を比較します。","レンズを中心から線の端へ移します。","このホストのSVGだけが対象です。","HTML Canvasの画素取得ではありません。","描画済",["math-expression"]),
    item("settings-save","保存（模擬）","ボタン","保存動作とヘルプの選択を比較します。","通常操作で押すと、保存カウンターだけが増えます。","スカウター・ヘルプで選ぶと本来の操作は行いません。","外部へ保存しません。","待機",["settings-delete"]),
    item("settings-delete","削除（模擬）","ボタン","誤操作防止を確認します。","通常操作で押すと、削除カウンターだけが増えます。","ヘルプ選択では削除カウンターが増えないことを確認します。","何も削除しません。","待機",["settings-save"]),
    item("work-record","観測カード","カード","別の画面構造でも同じツールを使います。","試料の文字と図を順に拡大します。","保存と削除は模擬です。","同一オリジンの合成ホストです。","表示中"),
    item("work-toggle","照明を切替","ボタン","別ホスト固有の状態更新を確認します。","通常操作でクリックすると図と状態が切り替わります。","このホスト内の見本だけを変えます。","実機やシステムは変更しません。","待機",["work-record"]),
    item("work-save","観測を記録（模擬）","ボタン","補助窓の選択と保存の違いを確認します。","通常操作で保存カウンターが増えます。","ヘルプ選択は動作しません。","何も外部へ送信しません。","待機"),
    item("work-delete","観測を除去（模擬）","ボタン","安全なヘルプ選択を確認します。","通常操作で削除カウンターが増えます。","ヘルプ選択は動作しません。","何も削除しません。","待機")
  ];
  const all=Object.fromEntries(hostRegistry.map(x=>[x.id,x]));
  const extra={
   table:['表・ダッシュボード','表','<table><caption>合成値</caption><tr><th scope="col">対象</th><th scope="col">値</th></tr><tr><td>線幅</td><td>20 px</td></tr><tr><td>観察値</td><td>0.45</td></tr></table>'],
   graphics:['SVG・Canvas','SVG・Canvas','<svg viewBox="0 0 180 80" role="img" aria-label="図形"><circle cx="90" cy="40" r="32" fill="#297580"/></svg><p>SVGの下に基準Canvasを並べました。Canvas自体は拡大対象外。</p>'],
   model:['3Dオブジェクト','CSS 3D','<div style="margin:1rem;border:3px solid;padding:1rem;transform:perspective(180px) rotateY(22deg)">CSS立体対照</div><p>3Dシーンの再描画ではありません。</p>'],
   code:['プログラムコード','コード','<pre style="white-space:pre-wrap">const scale = 2;\n// 閲覧専用</pre>'],
   progress:['アニメーション・進捗','進捗','<progress max="100" value="35" aria-label="合成進捗"></progress><p>処理完了と照合は別判定。</p>']
  };
  for(const [k,[n,t]] of Object.entries(extra))all['sample-'+k]=item('sample-'+k,n,t,'ライブ拡大の比較','対象を観察','合成ホスト','外部操作なし','表示中');
  all["sample-filter"]=item("sample-filter","合成検索欄","入力欄","入力の状態を観察","表示専用・入力不可","合成データ","外部送信なし","無効");
  all["sample-toggle"]=item("sample-toggle","表示切替","トグル","表示の状態切替","通常操作で押す","研究ホスト","合成状態だけ","観察");
  all["sample-jump"]=item("sample-jump","戻り方の案内","リンク","確認室の入口へ移動","通常操作で選ぶ","同じページ内","外部への遷移なし","待機");
  const selectors=["document","table","math","graphics","model","code","settings","progress","archive"];
  const captions={document:"文書・表",archive:"史料・画像",math:"式・グラフ",settings:"UI設定",...Object.fromEntries(Object.entries(extra).map(([k,[n]])=>[k,n]))};
  const attrs=id=>{
    const x=all[id];
    return 'data-acw-id="'+id+'" data-acw-name="'+x.name+'" data-acw-type="'+x.type+'" data-acw-help="'+x.purpose+'"';
  };
  const actions=(a,b)=>'<div class="sample-actions"><button type="button" '+attrs(a)+' data-sample-operation="save">'+all[a].name+'</button><button type="button" '+attrs(b)+' data-sample-operation="delete">'+all[b].name+'</button></div><p class="sample-count">保存 <output data-acw-counter="save">0</output> ／ 削除 <output data-acw-counter="delete">0</output>（画面内の模擬回数）</p>';
  const scenes={
    document:n=>'<h3>閲覧メモ〈見本〉</h3><article '+attrs('note-body')+'><p class="sample-lead" data-acw-live="note">版 '+(n+1)+' · '+(n%2?'夜の観察：反射した線を追う。':'朝の観察：紙面の細い罫線を追う。')+'</p><span data-ruler style="display:inline-block;width:20px;height:5px;background:#345"></span><p>よく読む場所はレンズ中央へ。紙面の余白、見出し、細線の違いは外周で比べられます。</p></article><table '+attrs('note-table')+'><caption>観察表（合成）</caption><thead><tr><th scope="col">資料</th><th scope="col">中央</th><th scope="col">外周</th></tr></thead><tbody><tr><th scope="row">本文</th><td>整列</td><td>比較</td></tr><tr><th scope="row">罫線</th><td>直線</td><td>変形</td></tr></tbody></table>',
    archive:n=>'<h3>地形史料ノート〈合成〉</h3><figure '+attrs('atlas-image')+'><img alt="緑の稜線、川沿いの道、二つの観測点を描いた合成地形図" src="'+photo+'"><figcaption data-acw-live="note">遠景の縮図・観察番号 '+(n+1)+'</figcaption></figure><ol class="sample-timeline" '+attrs('atlas-date')+'><li>第01票：図版の輪郭</li><li>第02票：現代の案内線</li><li>第03票：対応は未確認</li></ol>',
    math:n=>'<h3>関数比較〈見本〉</h3><p class="sample-lead" '+attrs('math-expression')+' data-acw-live="note">y = '+(n%2?'−':'')+'x²　·　例 '+(n+1)+'</p><svg '+attrs('math-plot')+' role="img" aria-label="格子に放物線" viewBox="0 0 320 150"><path d="M20 25H300M20 50H300M20 75H300M20 100H300M20 125H300M40 15V135M80 15V135M120 15V135M160 15V135M200 15V135M240 15V135M280 15V135" fill="none" stroke="#99a9b8"/><path d="M160 12V139M17 75H303" fill="none" stroke="#274756" stroke-width="2"/><path transform="'+(n%2?'translate(0 150) scale(1 -1)':'translate(0 0)')+'" d="M50 30Q160 195 270 30" fill="none" stroke="#aa3b15" stroke-width="4"/><circle cx="160" cy="75" r="3" fill="#274756"/></svg>',
    settings:n=>'<h3>共通設定〈模擬〉</h3><p data-acw-live="note">プロファイル '+(n+1)+' · 画面内だけで動作</p><p><label>合成検索欄 <input disabled '+attrs("sample-filter")+' value="読み取り例"></label></p><p><button type="button" role="switch" aria-checked="false" '+attrs("sample-toggle")+' data-sample-toggle>表示切替</button> <a '+attrs("sample-jump")+' href="#acw-live">入口へ</a></p>'+actions("settings-save","settings-delete")
  };
  for(const [k,[n,t,markup]] of Object.entries(extra))scenes[k]=v=>'<article '+attrs('sample-'+k)+'><h3>'+n+'</h3>'+markup+'<p data-acw-live="note">版 '+(v+1)+'</p></article>';
  function mount(root,name="museum"){
    if(!root || !["museum","workbench"].includes(name))throw new TypeError("Invalid research host");
    const secondary=name==="workbench";
    const registry=Object.freeze(Object.fromEntries(Object.values(all).filter(x=>x.id.startsWith("work-")===secondary).map(x=>[x.id,x])));
    root.classList.add("acw-sample-host");
    root.innerHTML=secondary?'<header class="sample-host-head"><b>HOST B / 観測工作台</b><button type="button" data-acw-host-action="mutate">試料を交換</button></header><section class="acw-sample-content sample-b" data-acw-surface data-lens-source aria-label="工作台のライブ試料"></section>':
      '<header class="sample-host-head"><b>HOST A / 4つの見本</b><button type="button" data-acw-host-action="mutate">内容を更新</button></header><nav class="sample-scenes" aria-label="見本の切替">'+selectors.map(k=>'<button type="button" data-acw-scene="'+k+'" aria-pressed="false">'+captions[k]+'</button>').join('')+'</nav><section class="acw-sample-content" data-acw-surface data-lens-source aria-label="4つのライブ見本"></section>';
    const surface=root.querySelector("[data-acw-surface]");surface.dataset.acwHost=name;
    const pixels=document.createElement('canvas');pixels.width=180;pixels.height=52;pixels.hidden=true;pixels.setAttribute('aria-label','合成Canvas。レンズ対象外。');root.append(pixels);
    let scene="document", version=0, lit=false;
    const counts={save:0,delete:0};
    const lookup=id=>[...surface.querySelectorAll("[data-acw-id]")].find(el=>el.dataset.acwId===id)||null;
    const metadata=id=>registry[id]||null;
    const syncCounts=()=>Object.entries(counts).forEach(([key,value])=>{
      const out=surface.querySelector('[data-acw-counter="'+key+'"]');
      if(out)out.textContent=String(value);
    });
    const announce=()=>root.dispatchEvent(new CustomEvent("acw:hostchange",{bubbles:true,detail:{host:name,scene,version}}));
    const render=()=>{
      if(secondary){
        surface.innerHTML='<div class="sample-b-grid"><article '+attrs('work-record')+'><span class="sample-tag">LAB NOTE</span><h3 data-acw-live="note">試料 '+(version+1)+'</h3><p>照明：<b>'+(lit?'点灯':'消灯')+'</b>。カード・図形・別の操作で追従を確かめます。</p></article><figure><svg viewBox="0 0 220 90" role="img" aria-label="合成照明図"><rect x="8" y="8" width="204" height="74" rx="8" fill="'+(lit?'#fbdf99':'#526985')+'"/><circle cx="110" cy="45" r="'+(lit?22:12)+'" fill="'+(lit?'#fff6cf':'#c8d6e9')+'"/></svg><figcaption>照明応答・合成</figcaption></figure></div><button type="button" '+attrs('work-toggle')+' data-sample-operation="toggle">照明を切替</button>'+actions("work-save","work-delete");
      } else {
        surface.innerHTML=scenes[scene](version);
        for(const btn of root.querySelectorAll("[data-acw-scene]"))btn.setAttribute("aria-pressed",String(btn.dataset.acwScene===scene));
      }
      pixels.hidden=scene!=='graphics';if(!pixels.hidden){const c=pixels.getContext('2d');c.clearRect(0,0,180,52);c.fillStyle='#92512a';c.fillRect(12+version%6,7,115,35);}
      syncCounts();announce();
    };
    const setScene=key=>{
      if(secondary||!selectors.includes(key))return false;
      scene=key;render();return true;
    };
    const click=event=>{
      const el=event.target.closest?.("button");
      if(!el||!root.contains(el))return;
      if(el.dataset.acwScene){setScene(el.dataset.acwScene);return;}
      if(el.dataset.acwHostAction==="mutate"){version++;render();return;}
      if(el.hasAttribute('data-sample-toggle')){el.setAttribute('aria-checked',String(el.getAttribute('aria-checked')!=='true'));announce();return;}
      const op=el.dataset.sampleOperation;
      if(op==="toggle"){lit=!lit;version++;render();lookup('work-toggle')?.focus();return;}
      if(Object.hasOwn(counts,op)){counts[op]++;syncCounts();announce();}
    };
    root.addEventListener("click",click);
    render();
    return {root,surface,registry,lookup,metadata,setScene,dispose:()=>root.removeEventListener("click",click)};
  }
  g.ACWHosts=Object.freeze({mount});
})(globalThis);
