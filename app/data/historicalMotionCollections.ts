import {museumCatalog, type CatalogRecord} from './museumClassification';
import {dialupBbsExhibits, dialupBbsRoom} from './dialupBbsExhibits';

export type HistoricDisplayMode = 'cui' | 'gui' | 'mixed';
export type HistoricMotionKind = 'blink' | 'text-reveal' | 'scroll' | 'progress' | 'cursor' | 'window' | 'state-change' | 'graphic-draw';
export type ProvenanceState = 'not-reviewed' | 'source-backed' | 'conceptual-reconstruction' | 'creative-comparison';

export type CollectionPlacement = {
  key: string;
  medium: HistoricDisplayMode;
  motion: readonly HistoricMotionKind[];
  platform: string;
  era: string | null;
  provenance: ProvenanceState;
  sources: readonly string[];
  note: string;
};
export type HistoricalMotionCollection = {
  id: string;
  title: string;
  description: string;
  placements: readonly CollectionPlacement[];
};

function bbsPlacement(
  id: typeof dialupBbsExhibits[number]['id'],
  medium: HistoricDisplayMode,
  motion: readonly HistoricMotionKind[],
  platform: string,
  note: string,
): CollectionPlacement {
  const work = dialupBbsExhibits.find(exhibit => exhibit.id === id);
  if (!work) throw new Error('Unknown BBS exhibit: ' + id);
  return {key:`${dialupBbsRoom}:${id}`, medium, motion, platform, note,
    era:null, provenance:'not-reviewed', sources:work.sourceIds};
}

// Curatorial placements can overlap between collections. This is not a second
// copy of the exhibit or a second count in museumTotal.
// An independent reconstruction can get a new permanent exhibit ID in its room.
export const historicalMotionCollections: readonly HistoricalMotionCollection[] = [
  {
    id: 'terminal-rhythm',
    title: '端末のリズム',
    description: '文字、点滅、行送り、スクロールが時間を伝える表現。',
    placements: [
      {key:'ms-dos-pc-command-line:rotating-spinner',medium:'cui',motion:['blink'],platform:'MS-DOS風',era:null,provenance:'not-reviewed',sources:[],note:'文字の切替を観察'},
      {key:'ms-dos-pc-command-line:text-progress',medium:'cui',motion:['progress'],platform:'MS-DOS風',era:null,provenance:'not-reviewed',sources:[],note:'文字による進捗表示'},
      {key:'linux-unix:unix-login',medium:'cui',motion:['text-reveal','cursor'],platform:'UNIX系端末',era:null,provenance:'not-reviewed',sources:[],note:'文字入力と応答の間'},
      {key:'linux-unix:linux-kernel-boot',medium:'cui',motion:['text-reveal','scroll'],platform:'Linux起動ログの再構成',era:null,provenance:'not-reviewed',sources:[],note:'ログの更新とスクロール'},
      bbsPlacement('bbs-03','cui',['text-reveal'],'文字端末','回線速度に応じて文字が届く'),
      bbsPlacement('bbs-04','cui',['text-reveal'],'日本語通信端末','文字コードの復号と表示の間'),
      bbsPlacement('bbs-05','cui',['text-reveal','scroll'],'掲示板端末','行の書換とスクロール方式の比較'),
      bbsPlacement('bbs-06','cui',['text-reveal','cursor'],'ANSI端末','受信した制御列で文字と色が現れる'),
      bbsPlacement('bbs-07','cui',['cursor','state-change'],'ANSI端末','全コマと差分の画面更新を比較'),
      bbsPlacement('bbs-08','cui',['blink','state-change'],'ANSI端末','点滅と明るい背景の属性を比較'),
    ],
  },
  {
    id: 'process-steps',
    title: '処理の進行を伝える',
    description: '進捗、ファイル操作、起動など、操作から結果までの段階を比較。',
    placements: [
      {key:'ms-dos-pc-command-line:text-progress',medium:'cui',motion:['progress'],platform:'MS-DOS風',era:null,provenance:'not-reviewed',sources:[],note:'端末の文字進捗'},
      {key:'ms-dos-pc-command-line:file-copy',medium:'cui',motion:['text-reveal','progress'],platform:'MS-DOS風',era:null,provenance:'not-reviewed',sources:[],note:'ファイル名の逐次表示'},
      {key:'ms-dos-pc-command-line:compile-build',medium:'cui',motion:['text-reveal','state-change'],platform:'MS-DOS風',era:null,provenance:'not-reviewed',sources:[],note:'工程と結果'},
      {key:'linux-unix:linux-kernel-boot',medium:'cui',motion:['text-reveal','scroll'],platform:'Linux起動ログの再構成',era:null,provenance:'not-reviewed',sources:[],note:'起動工程の表示'},
      {key:'macintosh:macintosh-boot',medium:'gui',motion:['state-change','progress'],platform:'Macintosh',era:null,provenance:'not-reviewed',sources:[],note:'起動からデスクトップへの変化'},
      bbsPlacement('bbs-09','mixed',['blink','state-change'],'モデムの表示灯','通信状態を表示灯で読み取る'),
      bbsPlacement('bbs-10','cui',['text-reveal','state-change'],'モデム接続端末','発呼から接続までの段階を追う'),
      bbsPlacement('bbs-11','cui',['progress','state-change'],'XMODEM転送端末','検査・再送・確定の進捗を追う'),
      bbsPlacement('bbs-12','cui',['text-reveal','progress'],'BBS自動巡回','掲示板を巡回してログを取得する'),
      bbsPlacement('bbs-14','cui',['text-reveal','state-change'],'BBS Door端末','ゲームの入力・応答・BBS帰還を追う'),
    ],
  },
  {
    id: 'gui-direct-interaction',
    title: 'GUIの直接操作',
    description: '指し示す、つかむ、窓を動かすなど、画面が操作へ応じる表現。',
    placements: [
      {key:'cursor:standard-arrow',medium:'gui',motion:['cursor'],platform:'ポインター',era:null,provenance:'not-reviewed',sources:[],note:'指示位置と選択'},
      {key:'cursor:waiting-pointer',medium:'gui',motion:['cursor','blink'],platform:'ポインター',era:null,provenance:'not-reviewed',sources:[],note:'操作位置に付随する待機'},
      {key:'macintosh:window-controls',medium:'gui',motion:['window','state-change'],platform:'Macintosh',era:null,provenance:'not-reviewed',sources:[],note:'窓の移動と開閉'},
      {key:'macintosh:finder',medium:'gui',motion:['cursor','state-change'],platform:'Macintosh Finder',era:null,provenance:'not-reviewed',sources:[],note:'アイコンを直接扱う'},
      bbsPlacement('bbs-13','mixed',['graphic-draw','cursor','state-change'],'RIPscrip端末','描画されたボタンをポインターやキーで操作する'),
    ],
  },
];

export function resolveHistoricalMotionCollections(catalog: readonly CatalogRecord[] = museumCatalog) {
  const index = new Map(catalog.map(record => [record.key, record] as const));
  return historicalMotionCollections.map(collection => {
    const seen = new Set<string>();
    const exhibits = collection.placements.map(placement => {
      if (seen.has(placement.key)) throw new Error('Repeated placement within one collection: ' + placement.key);
      seen.add(placement.key);
      const record = index.get(placement.key);
      if (!record) throw new Error('Unknown museum record: ' + placement.key);
      if (!record.categories.includes('historical')) throw new Error('Non-historical reference: ' + placement.key);
      return {...placement, record};
    });
    return {...collection, exhibits};
  });
}

export function historicalCollectionSummary() {
  const all = resolveHistoricalMotionCollections();
  return {
    collections: all.length,
    placements: all.reduce((sum, group) => sum + group.exhibits.length, 0),
    distinctWorks: new Set(all.flatMap(group => group.exhibits.map(e => e.key))).size,
  };
}
