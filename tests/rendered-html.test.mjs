import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../", import.meta.url);
const outputRoot = new URL("../out/", import.meta.url);

function readCssBlock(css, marker) {
  const markerIndex = css.indexOf(marker);
  assert.notEqual(markerIndex, -1, `${marker} が見つかりません`);
  const openIndex = css.indexOf("{", markerIndex);
  let depth = 0;
  for (let index = openIndex; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) return css.slice(openIndex + 1, index);
  }
  assert.fail(`${marker} の閉じ括弧が見つかりません`);
}

test("GitHub Pages用の静的HTMLへ9種類の展示を書き出す", async () => {
  const html = await readFile(new URL("index.html", outputRoot), "utf8");

  assert.match(html, /<html lang="ja">/);
  assert.match(html, /<title>DIGITAL MOTION ARCHIVE<\/title>/);
  assert.match(html, /<h1 class="museumTitleHeading">[\s\S]*DIGITAL MOTION ARCHIVE[\s\S]*<\/h1>/);
  assert.match(html, /ローディング、カーソル、UIアニメーションの歴史と再現/);
  assert.match(html, /CUIの回転文字/);
  assert.match(html, /点が増える表示/);
  assert.match(html, /Windows風の砂時計/);
  assert.match(html, /初期WebのGIF風スピナー/);
  assert.match(html, /Apple風の点が巡るスピナー/);
  assert.match(html, /Windows Vista風の青い光/);
  assert.match(html, /CSSの円弧スピナー/);
  assert.match(html, /プログレスバー/);
  assert.match(html, /スケルトンスクリーン/);
  assert.equal((html.match(/class="exhibit"/g) ?? []).length, 9);
  assert.equal((html.match(/class="stage" role="img"/g) ?? []).length, 9);
  assert.doesNotMatch(html, /72%/);
});

test("正式名称のタイトル導入、年代テーマ、確定演出、軽減モーションと再生操作を実装する", async () => {
  const [component, state, css, page, layout] = await Promise.all([
    readFile(new URL("app/components/MuseumTitleSequence.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/museum-title-sequence-state.ts", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
    readFile(new URL("app/page.tsx", projectRoot), "utf8"),
    readFile(new URL("app/layout.tsx", projectRoot), "utf8"),
  ]);

  for (const theme of ["MAINFRAME", "GUI", "WEB", "TOUCH", "GENERATIVE UI"]) {
    assert.match(state, new RegExp(`theme: "${theme}"`));
  }
  for (const phase of ["index-complete", "typing-hold", "signal-lock"]) {
    assert.match(state, new RegExp(`\\| "${phase}"`));
  }
  assert.match(state, /signalBrighten: 150/);
  assert.match(state, /signalNoise: 200/);
  assert.match(state, /signalLocked: 180/);
  assert.match(state, /lastEra: 400/);
  assert.match(component, /className="museumTitleEraTheme"/);
  assert.match(component, /ARCHIVE_ERAS\.map/);
  assert.match(component, /className="museumTitleTimeline"/);
  assert.match(component, /className="museumTitleTimelineNode"/);
  assert.match(component, /const timelineCount = ARCHIVE_ERAS\.length/);
  assert.match(component, /getTimelineProgressPercent\(sequence, timelineCount\)/);
  assert.match(component, /"--museum-title-timeline-count"/);
  assert.match(component, /"--museum-title-timeline-progress"/);
  assert.match(component, /data-state=\{getTimelineNodeState\(index, sequence\)\}/);
  assert.match(component, /ARCHIVE INDEX COMPLETE/);
  assert.match(component, /className="museumTitleSignalFrame"/);
  assert.match(component, /className="museumTitleSignalNoise" aria-hidden="true"/);
  assert.match(component, /SIGNAL LOCKED/);
  assert.match(component, /window\.sessionStorage\.getItem\(TITLE_SEQUENCE_STORAGE_KEY\)/);
  assert.match(component, /window\.sessionStorage\.setItem\(TITLE_SEQUENCE_STORAGE_KEY, "seen"\)/);
  assert.match(component, /if \(sequence\.phase !== "complete"\) return;\s*rememberSequence\(\)/);
  assert.match(component, /window\.matchMedia\(REDUCED_MOTION_QUERY\)/);
  assert.match(component, /window\.clearTimeout/);
  assert.match(component, /removeEventListener\("change", handleMotionPreference\)/);
  assert.match(component, /<span className="visuallyHidden">\{TITLE\}<\/span>/);
  assert.match(component, /<span className="museumTitleAnimated" aria-hidden="true">/);
  assert.match(component, /className="museumTitleReplay"/);
  assert.match(component, /onClick=\{replay\}/);
  assert.match(component, /<button className="museumTitleReplay" type="button" onClick=\{replay\}>/);
  assert.match(component, /RUN INTRO AGAIN/);
  assert.match(page, /<MuseumTitleSequence \/>/);
  assert.match(page, /© DIGITAL MOTION ARCHIVE/);
  assert.match(layout, /title: "DIGITAL MOTION ARCHIVE"/);
  assert.match(css, /\.museumTitleStage\s*\{[\s\S]*min-height:/);
  assert.match(css, /\.museumTitleText\s*\{[\s\S]*flex-wrap: wrap/);
  assert.match(css, /\.museumTitleSegment\s*\{[\s\S]*white-space: nowrap/);
  assert.match(css, /@media \(max-width: 650px\)[\s\S]*\.museumTitleText\s*\{[\s\S]*flex-direction: column/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.museumTitleAnimated\s*\{\s*display: none/);
  assert.match(css, /\.museumTitleReplay:focus-visible/);
  assert.match(css, /@keyframes museum-title-signal-brighten/);
  assert.match(css, /museum-title-signal-brighten 150ms/);
  assert.match(css, /repeat\(var\(--museum-title-timeline-count, 1\), minmax\(0, 1fr\)\)/);
  assert.match(css, /left: calc\(50% \/ var\(--museum-title-timeline-count, 1\)\)/);
  assert.match(css, /clip-path: inset\(0 calc\(100% - var\(--museum-title-timeline-progress, 0%\)\) 0 0\)/);
  assert.doesNotMatch(css, /museumTitleTimeline\[data-completed=/);
  assert.match(css, /@keyframes museum-title-signal-noise/);
  assert.match(css, /@keyframes museum-title-signal-jitter/);
  assert.match(css, /@keyframes museum-title-index-lock/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.museumTitleSignalNoise/);
});

test("既存9展示の下へ閉じたMS-DOS展示室と既存8種類・BBS12作品を書き出す", async () => {
  const html = await readFile(new URL("index.html", outputRoot), "utf8");

  assert.match(html, /時代別展示室/);
  assert.match(html, /MS-DOS・PCコマンドライン展示室/);
  assert.match(html, /1980年代〜1990年代/);
  assert.match(html, /文字だけで待機や進捗を表現した時代/);
  assert.match(html, /20(?:<!-- -->)? EXHIBITS/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(
    html,
    /aria-controls="ms-dos-pc-command-line-panel"/,
  );
  assert.match(html, /id="ms-dos-pc-command-line-panel"/);
  assert.equal((html.match(/class="dosExhibit"/g) ?? []).length, 8);
  assert.equal((html.match(/再現方法を見る/g) ?? []).length, 13);
  assert.equal((html.match(/実装コメント/g) ?? []).length, 21);

  for (const title of [
    "回転スピナー",
    "ドット増加",
    "点滅する待機表示",
    "文字プログレスバー",
    "ファイルコピー表示",
    "圧縮ファイル展開表示",
    "コンパイル進行表示",
    "ディスク確認風表示",
  ]) {
    assert.match(html, new RegExp(title));
  }

  assert.match(html, /当時広く使われた表現/);
  assert.match(html, /時代風の再現/);
});

test("カーソル展示室と8種類の体験展示を書き出す", async () => {
  const html = await readFile(new URL("index.html", outputRoot), "utf8");

  assert.match(html, /カーソル展示室/);
  assert.match(html, /aria-controls="cursor-room-panel"/);
  assert.match(html, /id="cursor-room-panel"/);
  assert.match(
    html,
    /id="cursor-room-panel"[^>]*aria-hidden="true"[^>]*inert=""/,
  );
  assert.match(html, /8(?:<!-- -->)? EXHIBITS/);
  assert.equal((html.match(/class="cursorExhibit"/g) ?? []).length, 8);
  assert.match(html, /CSS \/ JavaScript \/ Pointer Events で再構成した体験展示/);
  assert.match(html, /ローディング展示室を見る/);
  assert.match(html, /スクロール展示室 \/ 通知・警告展示室 — 準備中/);
  assert.equal((html.match(/class="arrowSelectionTarget"/g) ?? []).length, 3);
  assert.equal((html.match(/class="arrowSelectionTarget"[^>]*aria-pressed="false"/g) ?? []).length, 3);
  assert.match(html, /FILE/);
  assert.match(html, /WINDOW/);
  assert.match(html, /FOLDER/);
  assert.match(html, /NO SELECTION/);

  for (const title of [
    "標準矢印カーソル",
    "リンク用の手カーソル",
    "Iビームカーソル",
    "待機カーソル",
    "禁止カーソル",
    "ドラッグ中カーソル",
    "クリックエフェクト",
    "カーソルの残像",
  ]) {
    assert.match(html, new RegExp(title));
  }
});

test("カーソル展示のデータ、Pointer Events、性能とアクセシビリティ対応を実装する", async () => {
  const [data, component, css] = await Promise.all([
    readFile(new URL("app/data/cursorExhibits.ts", projectRoot), "utf8"),
    readFile(new URL("app/components/CursorExhibitRoom.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);

  assert.equal((data.match(/\n    id: "/g) ?? []).length, 8);
  for (const field of ["name", "category", "period", "purpose", "description", "interaction", "technologies", "relatedExhibits"]) {
    assert.match(data, new RegExp(`${field}:`));
  }
  assert.match(component, /onPointerMove/);
  assert.match(component, /onPointerDown/);
  assert.match(component, /setPointerCapture/);
  assert.match(component, /window\.requestAnimationFrame/);
  assert.match(component, /window\.cancelAnimationFrame/);
  assert.match(component, /TRAIL_COUNT = 5/);
  assert.match(component, /function ArrowSelectionDemo\(\)/);
  assert.match(component, /<button[\s\S]*className="arrowSelectionTarget"[\s\S]*aria-pressed=\{selected\}/);
  assert.match(component, /selected \? "SELECTED" : "SELECT"/);
  assert.match(component, /onClick=\{\(\) => setSelectedTarget\(target\)\}/);
  assert.match(component, /key=\{roomOpen \? "room-open" : "room-closed"\}/);
  assert.match(component, /aria-hidden="true"/);
  assert.match(component, /inert=\{!isOpen\}/);
  assert.match(component, /const activatePointer =/);
  assert.match(
    component,
    /const activatePointer = \(event:[\s\S]*cursor\.style\.transform[\s\S]*event\.currentTarget\.dataset\.pointerActive = "true"/,
  );
  assert.match(component, /if \(!cursor\) return/);
  assert.match(component, /if \(roomOpen\) return/);
  assert.match(component, /stage\.dataset\.pointerActive = "false"/);
  assert.match(
    component,
    /onPointerLeave=\{\(event\) => \{\s*event\.currentTarget\.dataset\.pointerActive = "false"/,
  );
  assert.match(css, /@media \(hover: none\), \(pointer: coarse\)/);
  assert.match(css, /\.cursorPlayground\s*\{[\s\S]*touch-action: manipulation/);
  assert.match(css, /\.cursorPlayground\[data-demo="drag"\]\s*\{\s*touch-action: none/);
  assert.match(css, /\.arrowSelectionTarget:hover,[\s\S]*\.arrowSelectionTarget:focus-visible/);
  assert.match(css, /\.arrowSelectionTarget\[aria-pressed="true"\]/);
  assert.match(
    css,
    /@media \(max-width: 650px\)[\s\S]*\.arrowSelectionTargets\s*\{[\s\S]*grid-template-columns: 1fr/,
  );
  assert.match(
    css,
    /@media \(hover: none\), \(pointer: coarse\)[\s\S]*\.cursorPlayground\s*\{\s*touch-action: manipulation/,
  );
  assert.match(
    css,
    /@media \(hover: none\), \(pointer: coarse\)[\s\S]*\.cursorPlayground\[data-demo="drag"\]\s*\{\s*touch-action: none/,
  );
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.cursorTrailDot/);
  assert.match(css, /\.cursorPlayground\s*\{[\s\S]*overflow: hidden/);
  assert.match(css, /\.cursorExhibitGrid\s*\{[\s\S]*grid-template-columns: repeat\(2,/);
  assert.match(css, /@media \(max-width: 650px\)[\s\S]*\.cursorExhibitGrid\s*\{[\s\S]*grid-template-columns: 1fr/);
  assert.match(
    css,
    /@media \(hover: hover\) and \(pointer: fine\)\s*\{\s*\.cursorPlayground\[data-pointer-active="true"\],\s*\.cursorPlayground\[data-pointer-active="true"\] \*\s*\{\s*cursor: none/,
  );
  assert.doesNotMatch(
    css,
    /@media \(hover: hover\) and \(pointer: fine\)\s*\{\s*\.cursorPlayground,\s*\.cursorPlayground \*/,
  );
  assert.match(data, /ポインターを動かして選択対象へ合わせ/);
  assert.match(data, /Reactのローカルstateで3対象の選択状態と結果表示を切り替えています/);
});

test("Macintosh誕生展示室を加えた展示室・展示件数を表示する", async () => {
  const [html, page] = await Promise.all([
    readFile(new URL("index.html", outputRoot), "utf8"),
    readFile(new URL("app/page.tsx", projectRoot), "utf8"),
  ]);
  const normalizedHtml = html.replaceAll("<!-- -->", "");

  assert.match(normalizedHtml, /13 ROOMS \/ 298 OBJECTS/);
  assert.doesNotMatch(normalizedHtml, /3 ROOMS \/ 30 OBJECTS/);
  assert.equal((html.match(/class="roomCard(?: |")/g) ?? []).length, 7);
  assert.ok((html.match(/aria-expanded="false"/g) ?? []).length >= 8);
  assert.equal(
    (html.match(/class="exhibit"/g) ?? []).length
      + (html.match(/class="dosExhibit"/g) ?? []).length
      + (html.match(/class="unixExhibit"/g) ?? []).length
      + (html.match(/class="vanishedLoadingExhibit"/g) ?? []).length
      + (html.match(/class="cursorExhibit"/g) ?? []).length
      + (html.match(/class="appleEarlyExhibit"/g) ?? []).length
      + (html.match(/class="macExhibit"/g) ?? []).length
      + (html.match(/class="domOperation"/g) ?? []).length
      + (html.match(/class="dialupBbsExhibit"/g) ?? []).length,
      108,
  );
  assert.match(page, /const periodRoomCount = exhibitRooms\.length \+ 6/);
  assert.match(page, /const totalExhibitCount = permanentExhibitCount \+ periodExhibitCount \+ flashExhibitCount \+ 17 \+ waapiSampleCount/);
  assert.match(page, /cursorExhibits\.length \+ appleEarlyExhibitCount \+ macintoshBirthExhibitCount/);
  assert.match(page, /periodExhibitCount \+ flashExhibitCount/);
  assert.match(page, /exhibit\.kind === "vanished-os" \? exhibit\.loadingExhibits\.length : 1/);
  assert.doesNotMatch(page, /3 ROOMS \/ 30 OBJECTS/);
});

test("Macintosh誕生展示室へ18種類の操作展示を書き出す", async () => {
  const [html, data, component, css] = await Promise.all([
    readFile(new URL("index.html", outputRoot), "utf8"),
    readFile(new URL("app/data/macintoshBirthExhibits.ts", projectRoot), "utf8"),
    readFile(new URL("app/components/MacintoshBirthExhibitRoom.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);
  const normalizedHtml = html.replaceAll("<!-- -->", "");
  assert.match(normalizedHtml, /Macintosh誕生展示室/);
  assert.match(normalizedHtml, /1984–1991/);
  assert.match(normalizedHtml, /18 EXHIBITS/);
  assert.equal((html.match(/class="macExhibit"/g) ?? []).length, 18);
  assert.equal((data.match(/^  \{ id: /gm) ?? []).length, 18);
  assert.match(html, /aria-controls="macintosh-birth-room-panel"/);
  assert.match(html, /id="macintosh-birth-room-panel"[^>]*aria-hidden="true"[^>]*inert=""/);
  for (const title of ["Macintosh起動体験", "Finderで直接操作する", "ウィンドウ操作", "マウスとポインタ", "スクロールバー", "デスクアクセサリ", "MacPaint", "MacWrite", "Macintoshフォント", "Susan Kareとアイコンデザイン", "System 1〜System 6", "MultiFinder", "System 7", "Balloon Help", "Macintosh機種の変遷", "Macintosh IIとカラー化", "Macintoshサウンド", "Apple IIからMacintoshへ"]) assert.match(normalizedHtml, new RegExp(title));
  assert.match(component, /window\.setTimeout/);
  assert.match(component, /window\.clearTimeout/);
  assert.match(component, /visibilitychange/);
  assert.match(component, /prefers-reduced-motion: reduce/);
  assert.match(component, /onPointerDown/);
  assert.match(component, /setPointerCapture/);
  assert.match(component, /getContext\("2d"\)/);
  assert.match(component, /AudioContext/);
  assert.match(component, /AppleⅠ\/AppleⅡ展示室へ戻る/);
  assert.match(css, /\.macExhibitGrid/);
  assert.match(css, /@media \(max-width:520px\)/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(component, /type BootState = "off" \| "diagnostic" \| "happy" \| "need-disk" \| "loading" \| "finder"/);
  assert.match(component, /Happy Mac/);
  assert.doesNotMatch(data, /起動時に現れる状態|Sad Macと起動停止/);
  assert.match(component, /\?付きフロッピー/);
  assert.doesNotMatch(component, /Sad Mac|0000 00F0|state === "sad"/);
  assert.match(component, /System 1 \/ Finder 1\.x/);
  assert.match(component, /macFinderMenuBar/);
  assert.match(component, /macCloseBox/);
  assert.match(component, /macScrollRail/);
  assert.match(component, /macGrowBox/);
  assert.match(component, /mode: "move" \| "grow"/);
  assert.match(component, /X \$\{position\.x\}px \/ Y \$\{position\.y\}px/);
  assert.match(component, /Welcome to Macintosh/);
  assert.match(component, /MacWrite is a WYSIWYG word processor/);
  assert.match(component, /MultiFinder \(1987\)/);
  assert.match(component, /Macintosh II（1987）/);
  assert.match(component, /macWatchCursor/);
  assert.match(component, /macPaintSelection/);
  assert.match(component, /type PaintSnapshot = \{ image: ImageData; selection: Rect \| null \}/);
  assert.match(component, /history\.current\.push\(\{ image: context\.getImageData\(0, 0, surface\.width, surface\.height\), selection \}\)/);
  assert.match(component, /ctx\.putImageData\(previous\.image, 0, 0\); setSelection\(previous\.selection\)/);
  assert.match(component, /history\.current = \[\]; setUndoCount\(0\)/);
  assert.match(component, /disabled=\{undoCount === 0\}/);
  assert.match(component, /content: ctx\.getImageData\(selection\.x, selection\.y, selection\.width, selection\.height\)/);
  assert.match(component, /ctx\.putImageData\(move\.base, 0, 0\)/);
  assert.match(component, /ctx\.fillStyle = "#fff"; ctx\.fillRect\(168, 98, 12, 12\)/);
  assert.match(component, />塗りつぶし<\/button>/);
  assert.match(component, /Read Meを復元/);
  assert.match(component, /const fileRect = event\.currentTarget\.getBoundingClientRect\(\)/);
  assert.match(component, /size: \{ width: fileRect\.width, height: fileRect\.height \}/);
  assert.match(component, /rectanglesOverlap\(fileRect, trash\)/);
  assert.match(component, /const isOverTrashRef = useRef\(false\)/);
  assert.match(component, /const shouldMoveToTrash = !cancelled && drag\.moved && isOverTrashRef\.current/);
  assert.match(component, /onPointerCancel=\{\(\) => finishFileDrag\(true\)\}/);
  assert.match(component, /onLostPointerCapture=\{\(\) => finishFileDrag\(\)\}/);
  assert.doesNotMatch(component, /event\.clientX - 30|event\.clientY - 24/);
  assert.match(css, /mac-marching-ants/);
  assert.match(css, /mac-watch-hand/);
  assert.doesNotMatch(css, /\.macDesktopField\s*\{[^}]*touch-action\s*:\s*none/);
  assert.match(css, /\.macDesktopItem\.macDraggableFile\s*\{[^}]*touch-action:\s*none/);
  assert.match(css, /\.macDesktopItem\.macDraggableFile,\.macDesktopItem\.macTrashTarget\s*\{[^}]*position:\s*absolute/);
  assert.match(css, /\.macPaintStage canvas\s*\{[^}]*touch-action:\s*none/);
  assert.match(css, /\.macPaintSelection\s*\{[^}]*touch-action:\s*none/);
  assert.doesNotMatch(component, /resize:both/);
  assert.doesNotMatch(css, /\.macWindow\s*\{[^}]*resize:both/);
});

test("Apple I / Apple II 展示室へ因果関係が分かる13展示を実装する", async () => {
  const [html, data, beginnerData, room, guide, interaction, controls, media, graphics, terminal, css] = await Promise.all([
    readFile(new URL("index.html", outputRoot), "utf8"),
    readFile(new URL("app/data/appleEarlyExhibits.ts", projectRoot), "utf8"),
    readFile(new URL("app/data/appleEarlyBeginnerGuide.ts", projectRoot), "utf8"),
    readFile(new URL("app/components/AppleEarlyEraExhibitRoom.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/AppleEarlyBeginnerGuide.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/AppleInteractionFlow.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/AppleEarlyDemoControls.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/AppleEarlyMediaDemos.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/AppleEarlyGraphicsDemos.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/AppleEarlyTerminalDemos.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);
  const normalizedHtml = html.replaceAll("<!-- -->", "");

  assert.match(normalizedHtml, /Apple I \/ Apple II 展示室/);
  assert.match(normalizedHtml, /1976–1979/);
  assert.match(normalizedHtml, /13 EXHIBITS/);
  assert.match(normalizedHtml, /Apple IからApple II、Disk IIへ/);
  assert.equal((normalizedHtml.match(/>ROOM \/ 1976–1979</g) ?? []).length, 1);
  assert.doesNotMatch(normalizedHtml, /Apple創成期展示室/);
  assert.doesNotMatch(normalizedHtml, /文字・カセット・カラー・ディスクが変えたコンピュータとの対話/);
  assert.doesNotMatch(normalizedHtml, /完成品になる前のコンピュータ/);
  assert.match(html, /aria-controls="apple-early-era-room-panel"/);
  assert.match(html, /id="apple-early-era-room-panel"[^>]*data-open="false"[^>]*role="region"[^>]*aria-labelledby="apple-early-era-room-toggle"[^>]*aria-hidden="true"[^>]*inert=""/);
  assert.equal((html.match(/class="appleEarlyExhibit"/g) ?? []).length, 13);
  assert.match(normalizedHtml, /はじめてのApple I \/ Apple II/);
  assert.match(normalizedHtml, /入門ツアーの章を選ぶ/);
  assert.match(html, /href="#apple-tour-apple-one-setup"/);
  assert.match(html, /href="#apple-one-setup-title"/);
  assert.match(html, /href="#apple-one-setup-details"/);
  for (const chapter of ["apple-one-setup", "apple-one-monitor", "apple-comparison", "apple-two-basic", "cassette-conversion", "media-comparison"]) {
    assert.match(html, new RegExp(`id="apple-tour-${chapter}"`));
  }
  assert.match(normalizedHtml, /BEGINNER TOUR/);
  assert.match(normalizedHtml, /詳しく触る/);
  assert.match(normalizedHtml, /HANDS-ON COLLECTION \/ 13 EXHIBITS/);

  for (const connection of ["キーボード", "テレビ / モニター", "電源", "カセットレコーダー", "Cassette Interface", "Apple I基板"]) {
    assert.match(normalizedHtml, new RegExp(connection.replace("/", "\\/")));
  }
  assert.match(normalizedHtml, /基板だけでは現在のPCのように使えず/);
  assert.match(normalizedHtml, /Apple IとApple IIで、何が変わったのか/);
  assert.match(normalizedHtml, /概念的な比較/);
  assert.match(normalizedHtml, /メモリの場所を指定/);
  assert.match(normalizedHtml, /0300は、コンピュータ内部の記憶場所/);
  assert.match(normalizedHtml, /LISTは、入力済みのプログラムを一覧表示/);
  assert.match(normalizedHtml, /RUNは、プログラムを先頭から実行/);
  assert.match(normalizedHtml, /0と1などのデータを、音の高低やパルスの違いへ変換/);
  assert.match(normalizedHtml, /音を再びコンピュータのデータへ戻します/);
  assert.match(normalizedHtml, /Apple I側では、Cassette Interface/);
  assert.match(normalizedHtml, /Apple II側では、利用者がSAVE／LOAD/);
  assert.match(normalizedHtml, /Disk IIで、何が便利になったのか/);
  assert.match(normalizedHtml, /トラック/);
  assert.match(normalizedHtml, /シーク/);
  assert.match(normalizedHtml, /用語解説 — 15語/);
  assert.equal((beginnerData.match(/term: "/g) ?? []).length, 15);
  assert.equal((beginnerData.match(/id: "apple-/g) ?? []).length, 4);
  assert.match(beginnerData, /as const/);
  assert.match(beginnerData, /readonly ComparisonRow\[\]/);

  for (const title of [
    "接続すると機能が増えるApple I", "メモリアドレスを入力する Apple I Monitor",
    "カセット信号を探す Apple Cassette Interface", "文字出力を送り続けるスクロール",
    "電源投入から入力可能になるまで", "BASICを書き、LISTで確認し、RUNする",
    "カセットへ保存し、読み戻す", "色ブロックで見るローレゾ描画",
    "ハイレゾで描くグラフ・図形・ゲーム画面", "ディスクを挿入してApple IIを起動する",
    "Disk IIの待ち方を比べる", "創作ゲームで見るディスクロード",
    "4種類のエラーと回復方法を比較する",
  ]) assert.match(normalizedHtml, new RegExp(title));

  assert.equal((data.match(/visualType: "/g) ?? []).length, 13);
  assert.match(data, /type AppleEarlyReconstructionLevel = "史料ベース" \| "概念再構成" \| "創作比較"/);
  assert.ok((normalizedHtml.match(/史料ベース/g) ?? []).length >= 2);
  assert.ok((normalizedHtml.match(/概念再構成/g) ?? []).length >= 9);
  assert.ok((normalizedHtml.match(/創作比較/g) ?? []).length >= 1);
  assert.equal((normalizedHtml.match(/>詳しい解説<\/summary>/g) ?? []).length, 13);
  assert.match(normalizedHtml, /この展示で見るもの/);
  assert.match(normalizedHtml, /参考資料/);
  assert.match(room, /document\.visibilityState/);
  assert.match(room, /prefers-reduced-motion: reduce/);
  assert.match(room, /AppleEarlyBeginnerGuide/);
  assert.match(guide, /useAppleSequence/);
  assert.match(guide, /showLoop=\{false\}/);
  assert.match(guide, /aria-live="polite"/);
  assert.match(guide, /role="img"/);
  assert.match(controls, /setStep\(prefersReducedMotion \? finalStep : 0\)/);
  assert.match(controls, /setPhase\(prefersReducedMotion \? "complete" : "idle"\)/);
  for (const stageLabel of ["利用者の操作", "機器・データの変化", "画面・音・ランプ", "できるようになったこと"]) assert.match(interaction, new RegExp(stageLabel));
  for (const capability of ["基板のみ", "動作可能になる", "文字を入力できる", "文字を確認できる", "プログラムを保存・読込できる"]) assert.match(terminal, new RegExp(capability));
  assert.match(media, /AudioContext/);
  assert.match(media, /useState\(true\)/);
  assert.match(media, /再生すると抽象化した信号音が鳴ります/);
  assert.match(media, /実機信号の正確な再現ではありません/);
  assert.match(media, /onBeforePlay=\{startWithSound\}/);
  assert.match(media, /const startWithSound = \(\) =>/);
  assert.match(media, /if \(soundEnabled\) startTone/);
  assert.match(media, /if \(!soundEnabled \|\| !isRunning \|\| !tone\) stopTone\(\)/);
  assert.match(media, /void contextRef\.current\?\.close\(\)/);
  assert.match(media, /props\.active && sequence\.phase === "running"/);
  assert.match(terminal, /onClick=\{\(\) => executeCommand\("LIST"\)\}/);
  assert.match(terminal, /onClick=\{\(\) => executeCommand\("RUN"\)\}/);
  for (const panel of ["プログラム", "操作", "結果"]) assert.match(normalizedHtml, new RegExp(panel));
  for (const purpose of ["プログラムを保存する", "プログラムを読み込む", "信号なし", "音量不足", "接続不良"]) assert.match(normalizedHtml, new RegExp(purpose));
  assert.match(media, /const reverse = purpose === "save"/);
  for (const useCase of ["関数グラフ", "教育用の幾何図形", "ゲームや地図を想定した線画"]) assert.match(normalizedHtml, new RegExp(useCase));
  assert.equal((graphics.match(/label: "/g) ?? []).length >= 3, true);
  assert.match(normalizedHtml, /ディスク未挿入/);
  assert.match(normalizedHtml, /起動完了/);
  assert.match(normalizedHtml, /プログラムを操作できる状態になりました/);
  assert.match(normalizedHtml, /カセットではレコーダーを操作してLOADしましたが/);
  assert.match(normalizedHtml, /待ち時間（概念比較）/);
  for (const feeling of ["比較的短く感じます", "ランプが途切れて見えます", "少し待ちます", "長く感じます"]) assert.match(media, new RegExp(feeling));
  for (const errorKind of ["カセット信号なし", "ディスク未挿入", "ディスク読込失敗", "BASIC命令エラー"]) assert.match(normalizedHtml, new RegExp(errorKind));
  assert.match(normalizedHtml, /テープレコーダー/);
  assert.match(normalizedHtml, /Cassette Interface/);
  assert.match(normalizedHtml, /内部動作の概念図/);
  assert.match(normalizedHtml, /実機風画面/);
  assert.match(normalizedHtml, /展示側ステータス/);
  assert.match(graphics, /requestAnimationFrame/);
  assert.match(graphics, /cancelAnimationFrame/);
  assert.match(graphics, /role="img"/);
  assert.doesNotMatch(graphics, />PLAY<|>PAUSE<|>RESET<|SPEED|LOOP/);
  assert.doesNotMatch(terminal, /\beval\s*\(/);
  assert.match(terminal, /JavaScriptは実行しません/);
  assert.match(css, /@media \(max-width: 520px\)/);
  assert.match(css, /\.appleBeginnerGuide/);
  assert.match(css, /\.appleComparisonRow/);
  assert.match(css, /\.appleCassetteConversion/);
  assert.match(css, /\.appleGlossary/);
  assert.match(css, /\.appleInteractionFlow/);
  assert.match(css, /\.appleBasicPanels/);
  assert.match(css, /\.appleDiskBootTimeline/);
  assert.match(css, /\.appleAccessTimeline/);
  assert.match(css, /@media \(max-width: 700px\)[\s\S]*\.appleCassetteConversion \{ grid-template-columns: 1fr/);
  assert.match(css, /@media \(max-width: 520px\)[\s\S]*\.appleGuidedSteps/);
  assert.doesNotMatch(css, /\.appleBeginner(?:Guide|Chapters|Comparison|CassetteConversion|Glossary)[^{]*\{[^}]*min-width:\s*\d+px/);
  assert.match(css, /\.roomCardAppleEarly/);
  assert.match(css, /\.appleSignalPath/);
  assert.match(css, /\.appleDiskViews/);
  assert.match(css, /\.appleRecoveryPath/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

test("Flash特別展示室へ18カテゴリ・66展示と優先デモを実装する", async () => {
  const [html, data, component, visuals, refinedVisuals, css] = await Promise.all([
    readFile(new URL("index.html", outputRoot), "utf8"),
    readFile(new URL("app/data/flashExhibits.ts", projectRoot), "utf8"),
    readFile(new URL("app/components/FlashSpecialExhibitRoom.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/FlashVisuals.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/FlashRefinedVisuals.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);

  assert.match(html, /Flash特別展示室/);
  assert.match(html, /Flashは何を、どのように動かしたのか/);
  assert.match(html.replaceAll("<!-- -->", ""), /18 CATEGORIES \/ 66 EXHIBITS/);
  assert.match(html, /aria-controls="flash-special-exhibit-panel"/);
  assert.match(html, /id="flash-special-exhibit-panel"[^>]*aria-hidden="true"[^>]*inert=""/);
  assert.equal((data.match(/^  \{ \.\.\.common, id:/gm) ?? []).length, 66);
  assert.equal((data.match(/^  \{ id: /gm) ?? []).length, 18);

  for (const category of [
    "基本アニメーション", "文字・ロゴ", "ベクター・図形変形", "マスク・画面転換",
    "ボタン・UI", "マウス連動", "キャラクター", "擬似物理", "パーティクル",
    "背景・空間表現", "擬似3D", "音連動", "Flashサイト演出", "バナー広告",
    "ゲーム演出", "芸術・実験表現", "制作技法", "Flash表現は現代Webへどう引き継がれたか",
  ]) assert.match(data, new RegExp(category));

  for (const title of [
    "シェイプトゥイーン", "モーショントゥイーン", "慣性カーソル追従", "ロゴの分解・集合",
    "円形マスク転換", "光粒子の噴出", "3Dカルーセル", "音楽ビジュアライザー",
    "スキップ可能なフルスクリーンイントロ", "点滅CTAと価格の飛び込み",
    "クリック・シューター", "12 / 24 / 30 / 60fps比較", "同じ動き：タイムラインからCSSへ",
  ]) assert.match(data, new RegExp(title.replaceAll("/", "\\/")));

  for (const field of ["flashTechnique", "modernTechnique", "interactionType", "reducedMotionFallback", "accessibilityNote"]) {
    assert.match(data, new RegExp(`${field}:`));
  }
  assert.match(component, /IntersectionObserver/);
  assert.match(component, /observer\.disconnect\(\)/);
  assert.match(component, /window\.matchMedia\(REDUCED_MOTION_QUERY\)/);
  assert.match(component, /removeEventListener\("change", update\)/);
  assert.match(visuals, /new AudioContext\(\)/);
  assert.match(visuals, /createAnalyser\(\)/);
  assert.match(visuals, /getByteFrequencyData/);
  assert.match(visuals, /getByteTimeDomainData/);
  assert.match(visuals, /oscillator\.start\(\)/);
  assert.doesNotMatch(visuals, /new Audio\(|autoplay/);
  assert.match(visuals, /oscillator\.stop/);
  assert.match(visuals, /context\.close/);
  assert.match(visuals, /cancelAnimationFrame/);
  assert.match(visuals, /refinedVisuals\[props\.exhibit\.visualType\]/);
  assert.match(refinedVisuals, /createAnalyser\(\)/);
  assert.match(visuals, /setPointerCapture/);
  assert.match(visuals, /<canvas/);
  assert.match(component, /すべて一時停止/);
  assert.match(component, /JavaScript・CSS・SVG・Canvasなど現代のWeb技術で再現/);
  assert.match(css, /\.flashExhibitGrid\s*\{[^}]*grid-template-columns: repeat\(3,/);
  assert.match(css, /@media \(max-width: 650px\)[\s\S]*\.flashExhibitGrid\s*\{[^}]*grid-template-columns: 1fr/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.flashVisual/);
  assert.match(css, /content-visibility: auto/);
});

test("再検討した9展示と現代Web継承比較を専用実装にする", async () => {
  const [data, visuals, refined, css] = await Promise.all([
    readFile(new URL("app/data/flashExhibits.ts", projectRoot), "utf8"),
    readFile(new URL("app/components/FlashVisuals.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/FlashRefinedVisuals.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);

  assert.match(data, /Flash表現は現代Webへどう引き継がれたか/);
  assert.match(data, /一つの制作環境に統合されていた動き、入力、音、描画/);
  for (const visualType of ["frames", "logo", "beat", "banner", "sprite", "score", "generative", "poem", "onion", "comparison-motion", "comparison-pointer", "comparison-media"]) {
    assert.match(refined, new RegExp(`(?:${visualType.replaceAll("-", "\\-")}|\\"${visualType}\\")`));
  }
  assert.match(visuals, /const Dedicated = refinedVisuals/);

  const characterPoseBlock = refined.match(/export const characterPoses: Pose\[\] = \[([\s\S]*?)\n\];/)?.[1] ?? "";
  const runPoseBlock = refined.match(/export const runPoses: Pose\[\] = \[([\s\S]*?)\n\];/)?.[1] ?? "";
  const readPoseNumbers = (block) => [...block.matchAll(/\{ label: "([^"]+)", headX: (-?\d+), headY: (-?\d+), body: (-?\d+), frontArm: (-?\d+), backArm: (-?\d+), frontLeg: (-?\d+), backLeg: (-?\d+), lift: (-?\d+), turn: (-?\d+) \}/g)].map((match) => ({
    label: match[1], headX: Number(match[2]), headY: Number(match[3]), body: Number(match[4]), frontArm: Number(match[5]), backArm: Number(match[6]), frontLeg: Number(match[7]), backLeg: Number(match[8]), lift: Number(match[9]), turn: Number(match[10]),
  }));
  const characterPoseData = readPoseNumbers(characterPoseBlock);
  const runPoseData = readPoseNumbers(runPoseBlock);
  assert.equal(characterPoseData.length, 8);
  assert.equal(runPoseData.length, 8);
  assert.match(refined, /FRAME \{currentFrame \+ 1\} \/ 8/);
  assert.match(refined, /前のフレーム/);
  assert.match(refined, /次のフレーム/);
  assert.match(refined, /setCurrentFrame\(\(frame\) => \(frame \+ 1\) % characterPoses\.length\)/);
  assert.match(refined, /disabled=\{running\}/);

  assert.match(refined, /"ORBITAL"\.split\(""\)/);
  assert.match(refined, /logoLetters\.map/);
  assert.match(refined, />集合<\/button>/);
  assert.match(refined, />分解<\/button>/);
  assert.match(css, /\.logoAssemblyStage span/);
  assert.match(css, /transition-delay: calc\(var\(--letter-index\) \* 65ms\)/);

  assert.match(refined, /const bpmOptions = \[72, 108, 144\]/);
  assert.match(refined, /nextBeatRef\.current \+= 60 \/ bpm/);
  assert.match(refined, /envelope\.gain\.exponentialRampToValueAtTime/);
  assert.match(refined, /getByteFrequencyData/);
  assert.match(refined, /const peak = level > 0\.06/);
  assert.match(refined, /data-running=\{started && active\}/);
  assert.match(refined, /context\.currentTime/);

  for (const className of ["adProduct", "adCopy", "adPrice", "adLimited", "adCta"]) assert.match(refined, new RegExp(`className="${className}"`));
  assert.match(refined, /DEMO CLICKED/);
  assert.match(refined, /DEMO ADVERTISEMENT/);
  assert.match(css, /@keyframes ad-product/);
  assert.match(css, /@keyframes ad-cta/);
  assert.match(css, /\.bannerCtaVisual\[data-running="true"\]/);

  assert.match(refined, /function SpriteRunVisual/);
  assert.match(refined, /export const runPoses: Pose\[\]/);
  assert.doesNotMatch(runPoseBlock, /TURN|FALL|LOOK/);
  assert.match(refined, /PoseFigure pose=\{runPoses\[currentFrame\]\}/);
  assert.match(refined, /\(frame \+ 1\) % runPoses\.length/);
  assert.equal(new Set(runPoseData.map((pose) => pose.frontArm)).size, 8);
  assert.equal(new Set(runPoseData.map((pose) => pose.backArm)).size, 8);
  assert.equal(new Set(runPoseData.map((pose) => pose.frontLeg)).size, 8);
  assert.equal(new Set(runPoseData.map((pose) => pose.backLeg)).size, 8);
  assert.equal(runPoseData[0].label, "CONTACT LEFT");
  assert.equal(runPoseData.at(-1).label, "UP RIGHT");
  assert.ok(Math.abs(runPoseData[0].frontArm - runPoseData.at(-1).frontArm) <= 20);
  assert.ok(Math.abs(runPoseData[0].frontLeg - runPoseData.at(-1).frontLeg) <= 10);
  assert.match(refined, /spriteFar/);
  assert.match(refined, /spriteFront/);
  assert.match(refined, /走行速度/);
  assert.match(refined, /spriteSpeeds\[speed\]/);
  assert.match(css, /\.spriteRunVisual\[data-running="false"\] \.spriteFar,[\s\S]*animation-play-state: paused/);

  assert.match(refined, /<span className="refinedFrameOutput" aria-hidden="true">FRAME/);
  assert.doesNotMatch(refined, /className="refinedFrameOutput"[^>]*aria-live/);
  assert.match(refined, /フレーム\$\{selected \+ 1\}.*を選択しました/);
  assert.match(refined, /自動再生を開始しました/);
  assert.match(refined, /自動再生を停止しました/);
  assert.match(refined, /<span className="spriteFrameOutput" aria-hidden="true">RUN FRAME/);
  assert.doesNotMatch(refined, /className="spriteFrameOutput"[^>]*aria-live/);
  assert.match(refined, /走行速度を\$\{/);
  assert.ok((refined.match(/className="refinedInteractionStatus" role="status" aria-live="polite"/g) ?? []).length >= 2);

  assert.match(refined, /type Damage = \{ id: number/);
  assert.match(refined, /setDamages\(\(items\) => \[\.\.\.items, damage\]\)/);
  assert.match(refined, /resetTimer\.current = window\.setTimeout\([\s\S]*setCombo\(0\); resetTimer\.current = null; \}, 1700\)/);
  assert.match(refined, /ULTRA 10 COMBO/);
  assert.match(refined, /POWER 5 COMBO/);
  assert.match(refined, /function ComboDamageVisual\(\{ active, reduced \}/);
  assert.match(refined, /const clearAllTimers = useCallback/);
  assert.match(refined, /comboRef\.current = 0;[\s\S]*setCombo\(0\);[\s\S]*setDamages\(\[\]\);/);
  assert.match(refined, /removalTimers\.current\.forEach\(\(timer\) => window\.clearTimeout\(timer\)\)/);
  assert.match(refined, /useEffect\(\(\) => \(\) => clearAllTimers\(\), \[clearAllTimers\]\)/);
  assert.match(refined, /if \(!active\) return <ComboDamageStage active=\{false\} reduced=\{reduced\} combo=\{0\} damages=\{\[\]\}/);
  assert.match(refined, /onClick=\{onHit\} disabled=\{!active\}/);
  assert.doesNotMatch(refined, /score \* 120 \|\| 120/);

  assert.match(refined, /function seededRandom/);
  assert.match(refined, /<svg viewBox="0 0 300 160"/);
  assert.match(refined, /<line key=/);
  assert.match(refined, /setSeed\(\(value\) => value \+ 7919\)/);
  assert.match(refined, /type="range"/);

  assert.equal((refined.match(/"光", "記憶", "画面", "速度", "夜", "窓", "音", "影"/g) ?? []).length, 1);
  assert.match(refined, /poemWords\.map\(\(word, index\) => <button/);
  assert.match(refined, /aria-pressed=\{selected === index\}/);
  assert.match(refined, /const sentence =/);
  assert.match(refined, /aria-live="polite"/);

  assert.match(refined, /const \[currentFrame, setCurrentFrame\] = useState\(3\)/);
  assert.match(refined, /PREV \{previous \+ 1\}/);
  assert.match(refined, /CURRENT \{currentFrame \+ 1\}/);
  assert.match(refined, /NEXT \{next \+ 1\}/);
  assert.match(refined, /前のみ/);
  assert.match(refined, /前後/);
  assert.match(refined, /次のみ/);

  assert.match(refined, /function MotionTweenComparisonVisual/);
  assert.match(refined, /function PointerComparisonVisual/);
  assert.match(refined, /function MediaComparisonVisual/);
  assert.match(refined, /FLASH時代/);
  assert.match(refined, /現代WEB/);
  for (const axis of ["制作単位", "実行環境", "コード", "再利用性", "外部連携", "アクセシビリティ", "依存"]) assert.match(refined, new RegExp(axis));
  assert.match(refined, /onPointerMove=\{move\}/);
  assert.match(css, /@media \(max-width: 650px\)[\s\S]*\.inheritanceDemos,[\s\S]*grid-template-columns: 1fr/);

  assert.match(refined, /window\.clearTimeout/);
  assert.match(refined, /cancelAnimationFrame/);
  assert.match(refined, /context\.suspend/);
  assert.match(refined, /context\.close/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.bannerCtaVisual/);
});

test("FlashバナーのCTAを安全に2回強調し、価格とreduced motionを調整する", async () => {
  const [data, refined, css] = await Promise.all([
    readFile(new URL("app/data/flashExhibits.ts", projectRoot), "utf8"),
    readFile(new URL("app/components/FlashRefinedVisuals.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);
  const ctaFrames = readCssBlock(css, "@keyframes ad-cta");
  const priceFrames = readCssBlock(css, "@keyframes ad-price");

  assert.match(data, /title: "点滅CTAと価格の飛び込み"/);
  assert.match(data, /CTAが短く2回だけ発光/);
  assert.match(data, /高速な点滅や常時点滅は使わず/);
  assert.match(refined, /<button type="button" className="adCta"/);
  assert.match(css, /\.adCta:focus-visible\s*\{[^}]*outline:/);
  assert.match(css, /\.bannerCtaVisual\[data-running="true"\] \.adCta\s*\{\s*animation: ad-cta 7s/);
  assert.match(css, /\.bannerCtaVisual\[data-running="true"\] \.adPrice\s*\{\s*animation: ad-price 7s/);

  assert.match(ctaFrames, /70%,78%\s*\{[^}]*opacity: 1;[^}]*scale\(1\.06\)[^}]*brightness\(1\.35\)[^}]*box-shadow: 0 0 0 5px rgb\(255 255 255 \/ 50%\),0 0 18px rgb\(255 216 78 \/ 70%\)/);
  assert.match(ctaFrames, /74%,82%,92%\s*\{[^}]*opacity: 1;[^}]*scale\(1\)[^}]*brightness\(1\)/);
  assert.doesNotMatch(ctaFrames, /(?:70%|74%|78%|82%|92%)[^{]*\{[^}]*opacity: 0/);
  const ctaPulseSelector = ctaFrames.match(/(70%,78%)\s*\{/)?.[1] ?? "";
  const ctaPulsePoints = ctaPulseSelector.split(",").filter(Boolean).map((value) => Number(value.replace("%", "")));
  assert.deepEqual(ctaPulsePoints, [70, 78]);
  assert.ok(Math.max(...ctaPulsePoints) - Math.min(...ctaPulsePoints) <= 10);

  assert.match(priceFrames, /40%\s*\{[^}]*scale\(1\.08\)[^}]*brightness\(1\.28\)[^}]*text-shadow:[^}]*48%/);
  assert.match(priceFrames, /45%,92%\s*\{[^}]*transform: none;[^}]*brightness\(1\)/);
  assert.equal((priceFrames.match(/brightness\(1\.28\)/g) ?? []).length, 1);

  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.bannerCtaVisual \.adPrice,\.bannerCtaVisual \.adCta\s*\{[^}]*animation: none !important;[^}]*opacity: 1;[^}]*transform: none;[^}]*filter: none;[^}]*box-shadow: none;/);
});

test("Flash専用展示の状態遷移、停止制御、操作可能なARIA構造を実装する", async () => {
  const [component, visuals, refinedVisuals, css] = await Promise.all([
    readFile(new URL("app/components/FlashSpecialExhibitRoom.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/FlashVisuals.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/FlashRefinedVisuals.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);

  assert.doesNotMatch(css, /var\(--variant\)[^;\n]*\s%\s[234]/);
  assert.doesNotMatch(css, /var\(--i\)[^;\n]*\s%\s[234]/);
  assert.match(css, /\.logoAssemblyVisual\[data-assembled="true"\]/);
  assert.match(css, /\.flashVisual-mask\[data-variant="1"\]/);
  assert.match(css, /\.flashVisual-burst\[data-variant="1"\]/);

  assert.match(component, /const runtimeActive = open && pageVisible && playing && !reduced/);
  assert.match(component, /const active = categoryActive && visible && globalPlaying && localPlaying && !reduced/);
  assert.match(component, /CONTINUOUS_INTERACTIVE_VISUALS/);
  assert.match(component, /visibilitychange/);
  assert.match(component, /aria-pressed=\{!localPlaying\}/);
  assert.match(css, /\.spriteRunVisual\[data-running="true"\]/);
  assert.match(css, /\.weatherVisual\[data-running="true"\]/);
  assert.match(css, /\.introVisual\[data-running="false"\]/);

  assert.match(visuals, /const \[selectedWeather, setSelectedWeather\]/);
  assert.match(visuals, /const weatherNames = \["雨", "雪", "炎"\]/);
  assert.match(visuals, /\(weather \+ 1\) % weatherNames\.length/);
  assert.match(visuals, /\[12, 24, 30, 60\]\.map/);
  assert.match(visuals, /const \[fpsPlaying, setFpsPlaying\]/);
  assert.match(css, /steps\(12,end\)/);
  assert.match(css, /steps\(24,end\)/);
  assert.match(css, /steps\(30,end\)/);
  assert.match(css, /steps\(60,end\)/);

  assert.match(visuals, /function ShooterVisual/);
  assert.match(visuals, /className=\{`shooterTarget/);
  assert.match(visuals, /setScore\(\(current\) => current \+ 100\)/);
  assert.match(visuals, /const reset = \(\) => \{ setTargets\(initialTargets\); setScore\(0\); \}/);
  assert.doesNotMatch(visuals, /shooterVisual[^\n]*onClick/);

  for (const control of [">START<", ">SKIP<", ">ENTER<", "左の部屋へ移動", "右の部屋へ移動", "SELECTED FRAME", "オニオンスキン"]) {
    assert.match(`${visuals}\n${refinedVisuals}`, new RegExp(control));
  }
  assert.match(visuals, /event\.key === "Escape"/);
  assert.match(visuals, /aria-current=\{currentSlide === index/);
  assert.match(visuals, /aria-expanded=\{menuOpen\}/);
  assert.match(visuals, /tabIndex=\{menuOpen \? 0 : -1\}/);
  assert.match(visuals, /getBoundingClientRect/);
  assert.match(visuals, /Math\.atan2/);
  assert.match(visuals, /Math\.cos\(angle\) \* 13/);

  assert.doesNotMatch(visuals, /role="img"/);
  assert.match(visuals, /role="group"/);
  assert.match(visuals, /ResizeObserver/);
  assert.match(visuals, /devicePixelRatio/);
  assert.match(visuals, /requestAnimationFrame/);
  assert.match(visuals, /cancelAnimationFrame/);
});

test("MS-DOS展示室の下へ閉じたLinux / UNIX展示室と5種類のデモを書き出す", async () => {
  const html = await readFile(new URL("index.html", outputRoot), "utf8");

  assert.match(html, /Linux \/ UNIX 展示室/);
  assert.match(html, /1970年代〜現在/);
  assert.match(
    html,
    /端末ログ、起動、サービス管理、パッケージ操作の多様な系譜/,
  );
  assert.match(html, /5(?:<!-- -->)? EXHIBITS/);
  assert.match(html, /aria-controls="linux-unix-panel"/);
  assert.match(html, /id="linux-unix-panel"/);
  assert.equal((html.match(/class="unixExhibit"/g) ?? []).length, 5);
  assert.equal((html.match(/JavaScriptで再構成したデモ/g) ?? []).length, 5);
  assert.equal((html.match(/>実行<\/button>/g) ?? []).length, 5);
  assert.equal((html.match(/>実機風<\/option>/g) ?? []).length, 5);
  assert.equal((html.match(/>観賞用<\/option>/g) ?? []).length, 5);

  for (const title of [
    "UNIX風ログイン",
    "Linuxカーネル起動ログ",
    "SysVinit風の起動表示",
    "Debian系APT風の進捗表示",
    "configure・make風コンパイル",
  ]) {
    assert.match(html, new RegExp(title));
  }

  assert.match(html, /Red Hat系などで見られたSysVinit風の再現/);
  assert.match(html, /Linux共通の標準表示ではありません/);
  assert.match(html, /実際の通信やパッケージ操作は行いません/);
  assert.match(html, /UNIX\/Linux開発環境/);
  assert.match(html, /実際のコマンド実行やコンパイルは行いません/);
  assert.doesNotMatch(html, /\b(?:\d{1,3}\.){3}\d{1,3}\b/);
});

test("独立した消えたOS展示室へ6 OS・18種類のLoading再構成を書き出す", async () => {
  const html = await readFile(new URL("index.html", outputRoot), "utf8");
  const vanishedRoomHtml = html.slice(
    html.indexOf('aria-controls="vanished-operating-systems-panel"'),
    html.indexOf('aria-controls="cursor-exhibit-room-panel"'),
  );

  assert.match(html, /消えたOS展示室/);
  assert.match(html, /主流から退いたOSが残した起動演出と設計思想/);
  assert.match(html, /6(?:<!-- -->)? EXHIBITS/);
  assert.match(
    html,
    /aria-controls="vanished-operating-systems-panel"/,
  );
  assert.match(html, /id="vanished-operating-systems-panel"/);
  assert.equal((html.match(/class="vanishedOsExhibit"/g) ?? []).length, 6);
  assert.equal((html.match(/class="vanishedLoadingExhibit"/g) ?? []).length, 18);
  assert.equal((vanishedRoomHtml.match(/>再生<\/button>/g) ?? []).length, 18);
  assert.equal((vanishedRoomHtml.match(/>停止<\/button>/g) ?? []).length, 18);
  assert.equal(
    (html.match(/JavaScriptとCSSによる教育・研究目的の歴史的表現の再構成（非公式）/g) ?? []).length,
    18,
  );
  assert.equal((html.match(/>史実として確認</g) ?? []).length, 18);
  assert.equal((html.match(/>演出上の補完</g) ?? []).length, 18);

  for (const osName of [
    "Classic Mac OS",
    "BeOS",
    "NeXTSTEP",
    "Palm OS",
    "webOS",
    "Windows Phone",
  ]) {
    assert.match(html, new RegExp(osName));
  }

  for (const category of [
    "OS起動",
    "アプリ・ファイル",
    "同期・通信",
    "更新・インストール",
  ]) {
    assert.match(html, new RegExp(category));
  }

  for (const loadingTitle of [
    "起動シンボルと拡張機能列",
    "腕時計カーソル",
    "ディスク／アプリケーション読込",
    "段階点灯する起動アイコン列",
    "Tracker起動待機",
    "ファイル処理とディスクアクセス",
    "システム起動メッセージ",
    "ディスクとサービスの読込",
    "Workspace Managerのアプリ読込",
    "HotSyncの進行表示",
    "データベース／アプリ読込",
    "ビーム送信の通信待機",
    "パルス型の起動待機",
    "カード型アプリの読込",
    "App Catalogの更新・インストール",
    "移動する点の起動待機",
    "アプリの「再開中」",
    "Storeの取得・更新進捗",
  ]) {
    assert.match(html, new RegExp(loadingTitle));
  }

  for (const heading of [
    "登場時期",
    "主な対象端末・ハードウェア",
    "起動・待機画面の特徴",
    "その後どうなったか",
    "後世に残した思想・技術",
  ]) {
    assert.equal((html.match(new RegExp(heading, "g")) ?? []).length, 6);
  }
});

test("展示室のデータ定義とタイマー停止・フォーカス復帰を実装する", async () => {
  const [roomData, accordion] = await Promise.all([
    readFile(new URL("app/data/exhibitRooms.ts", projectRoot), "utf8"),
    readFile(
      new URL("app/components/ExhibitRoomAccordion.tsx", projectRoot),
      "utf8",
    ),
  ]);

  assert.equal((roomData.match(/exhibitId: "/g) ?? []).length, 13);
  assert.equal((roomData.match(/\r?\n        kind: "dos"/g) ?? []).length, 8);
  assert.equal(
    (roomData.match(/\r?\n        kind: "terminal"/g) ?? []).length,
    5,
  );
  assert.match(roomData, /roomId: "ms-dos-pc-command-line"/);
  assert.match(roomData, /roomId: "linux-unix"/);
  assert.match(roomData, /roomId: "vanished-operating-systems"/);
  assert.match(roomData, /theme: "vanished"/);
  assert.match(roomData, /vanishedOperatingSystems/);
  assert.match(roomData, /type VanishedOsExhibit/);
  assert.match(
    roomData,
    /export type RoomExhibit =[\s\S]*\| VanishedOsExhibit/,
  );
  assert.match(roomData, /roomTitle: "消えたOS展示室"/);
  assert.match(roomData, /exhibits: vanishedOperatingSystems/);
  assert.match(roomData, /classification: "当時広く使われた表現"/);
  assert.match(roomData, /classification: "時代風の再現"/);
  assert.match(accordion, /window\.setInterval/);
  assert.match(accordion, /window\.clearInterval/);
  assert.match(accordion, /visibilitychange/);
  assert.match(
    accordion,
    /REDUCED_MOTION_QUERY = "\(prefers-reduced-motion: reduce\)"/,
  );
  assert.match(accordion, /window\.matchMedia\(REDUCED_MOTION_QUERY\)/);
  assert.match(
    accordion,
    /mediaQuery\.addEventListener\("change", updatePreference\)/,
  );
  assert.match(
    accordion,
    /mediaQuery\.removeEventListener\("change", updatePreference\)/,
  );
  assert.match(
    accordion,
    /const animationsActive =\s+runtimeActive && !prefersReducedMotion/,
  );
  assert.match(accordion, /aria-expanded=\{isOpen\}/);
  assert.match(accordion, /aria-controls=\{panelId\}/);
  assert.match(accordion, /inert=\{!isOpen\}/);
  assert.match(accordion, /toggleRef\.current\?\.focus\(\)/);
});

test("消えたOS展示のデータ・起動・停止・reduced motionを実装する", async () => {
  const [osData, player, accordion] = await Promise.all([
    readFile(
      new URL("app/data/vanishedOperatingSystems.ts", projectRoot),
      "utf8",
    ),
    readFile(
      new URL("app/components/VanishedOsPlayer.tsx", projectRoot),
      "utf8",
    ),
    readFile(
      new URL("app/components/ExhibitRoomAccordion.tsx", projectRoot),
      "utf8",
    ),
  ]);

  assert.equal((osData.match(/^    kind: "vanished-os"/gm) ?? []).length, 6);
  assert.equal((osData.match(/^    exhibitId: "/gm) ?? []).length, 6);
  assert.equal((osData.match(/^        demoId: "/gm) ?? []).length, 18);
  assert.equal((osData.match(/^        historicalBasis:/gm) ?? []).length, 18);
  assert.equal((osData.match(/^        reconstructionNote:/gm) ?? []).length, 18);
  assert.match(osData, /visualType: "classic-extension-parade"/);
  assert.match(osData, /visualType: "classic-watch-cursor"/);
  assert.match(osData, /visualType: "beos-boot-icons"/);
  assert.match(osData, /visualType: "nextstep-app-launch"/);
  assert.match(osData, /visualType: "palm-hotsync"/);
  assert.match(osData, /visualType: "palm-beam-transfer"/);
  assert.match(osData, /visualType: "webos-update-install"/);
  assert.match(osData, /visualType: "windows-phone-dots"/);
  assert.match(osData, /visualType: "windows-phone-store-update"/);
  assert.match(osData, /VANISHED_LOADING_CATEGORIES/);
  assert.match(osData, /"OS起動"/);
  assert.match(osData, /"同期・通信"/);
  assert.match(osData, /"更新・インストール"/);
  assert.match(osData, /Mac OS Xへの移行/);
  assert.match(osData, /Haiku/);
  assert.match(osData, /macOSやiOS/);
  assert.match(osData, /後継のwebOS/);
  assert.match(osData, /カード型マルチタスク/);
  assert.match(osData, /2019年にサポートを終え/);

  assert.match(player, /function useLoadingSimulation\(/);
  assert.match(player, /window\.setTimeout/);
  assert.match(player, /window\.clearTimeout/);
  assert.match(
    player,
    /simplified = prefersReducedMotion && phase === "running"[\s\S]*phase: simplified \? "complete" : phase[\s\S]*step: simplified \? totalSteps : step/,
  );
  assert.match(player, /setRunRevision\(\(current\) => current \+ 1\)/);
  assert.match(player, /setStep\(prefersReducedMotion \? totalSteps : 0\)/);
  assert.match(player, /setPhase\(prefersReducedMotion \? "complete" : "running"\)/);
  assert.match(player, /if \(phase === "running"\)/);
  assert.match(player, /disabled=\{simulation\.phase === "running"\}/);
  assert.match(player, /disabled=\{simulation\.phase !== "running"\}/);
  assert.match(player, /aria-label=\{`\$\{osTitle\}の「\$\{demo\.title\}」を\$\{runLabel\}`\}/);
  assert.match(player, /aria-live="polite"/);
  assert.match(player, /role="img"/);
  assert.match(player, /ClassicExtensionParade/);
  assert.match(player, /BeBootIcons/);
  assert.match(player, /NextBootMessages/);
  assert.match(player, /PalmHotSync/);
  assert.match(player, /WebOsUpdateInstall/);
  assert.match(player, /WindowsPhoneStoreUpdate/);
  assert.doesNotMatch(player, /new Audio|<img|https?:\/\//);

  assert.match(accordion, /exhibit\.kind === "vanished-os"/);
  assert.match(accordion, /active=\{runtimeActive\}/);
  assert.match(accordion, /VANISHED_LOADING_CATEGORIES/);
  assert.match(accordion, /exhibit\.loadingExhibits\.filter/);
  assert.match(accordion, /demo=\{demo\}/);
  assert.match(accordion, /史実として確認/);
  assert.match(accordion, /演出上の補完/);
  assert.match(accordion, /roomCard roomCardVanished/);
  assert.match(accordion, /vanishedOsGrid/);
});

test("Linux / UNIXデモの再実行・速度切替・安全な停止を実装する", async () => {
  const player = await readFile(
    new URL("app/components/TerminalDemoPlayer.tsx", projectRoot),
    "utf8",
  );

  assert.match(player, /function useTerminalSequence\(/);
  assert.match(player, /window\.setTimeout/);
  assert.match(player, /window\.clearTimeout/);
  assert.match(player, /setRunRevision\(\(current\) => current \+ 1\)/);
  assert.match(player, /setStepIndex\(0\)/);
  assert.match(player, /speed === "authentic"/);
  assert.match(player, /value="authentic"/);
  assert.match(player, /value="viewing"/);
  assert.match(player, /const runLabel = demo\.hasRun \? "再実行" : "実行"/);
  assert.match(player, /displayedStepIndex = prefersReducedMotion \? finalStepIndex/);
  assert.match(player, /delayFactor/);
  assert.match(player, /screenRef\.current\.scrollTop/);
  assert.match(player, /screenRef\.current\.scrollHeight/);
  assert.match(player, /data-active=\{active\}/);
  assert.match(player, /makeLoginSteps/);
  assert.match(player, /makeBootSteps/);
  assert.match(player, /makeSysvSteps/);
  assert.match(player, /makeAptSteps/);
  assert.match(player, /makeCompileSteps/);
  assert.match(player, /Password:/);
  assert.doesNotMatch(player, /Password:\s+\w+/);
  assert.match(player, /TERMINAL_SPINNER = \["\/", "-", "\\\\", "\|"\]/);
  assert.match(
    player,
    /lines: \["Build complete", "guest@archive:~\/museum\$"\]/,
  );
  assert.match(player, /role="log"/);
  assert.match(player, /aria-live="polite"/);

  const accordion = await readFile(
    new URL("app/components/ExhibitRoomAccordion.tsx", projectRoot),
    "utf8",
  );
  assert.match(accordion, /const runtimeActive = isOpen && isPageVisible/);
  assert.match(accordion, /active=\{runtimeActive\}/);
  assert.match(accordion, /prefersReducedMotion=\{prefersReducedMotion\}/);
});

test("CSSとJavaScriptをLoading-museumサブパスから参照する", async () => {
  const html = await readFile(new URL("index.html", outputRoot), "utf8");
  const assetPaths = [
    ...html.matchAll(/(?:href|src)="(\/Loading-museum\/_next\/[^"]+)"/g),
  ].map((match) => match[1]);

  assert.ok(assetPaths.some((path) => path.endsWith(".css")));
  assert.ok(assetPaths.some((path) => path.endsWith(".js")));

  for (const assetPath of new Set(assetPaths)) {
    const outputPath = assetPath.replace(/^\/Loading-museum\//, "");
    await access(new URL(outputPath, outputRoot));
  }
});

test("静的export設定と既存レスポンシブ・reduced-motion対応を維持する", async () => {
  const [config, css] = await Promise.all([
    readFile(new URL("next.config.ts", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);

  assert.match(config, /output:\s*"export"/);
  assert.match(config, /basePath:\s*pagesBasePath/);
  assert.match(config, /assetPrefix:\s*pagesBasePath/);
  assert.match(config, /repositoryName = "Loading-museum"/);
  assert.match(css, /@media \(max-width: 1000px\)/);
  assert.match(css, /@media \(max-width: 650px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\.timeline\s*\{[\s\S]*grid-template-columns: repeat\(3,/);
  assert.match(
    css,
    /\.dosExhibitGrid\s*\{[\s\S]*grid-template-columns: repeat\(2,/,
  );
  assert.match(css, /\.dosBlink\[data-active="true"\]/);
  assert.match(
    css,
    /@media \(max-width: 650px\)[\s\S]*\.dosExhibitGrid\s*\{[\s\S]*grid-template-columns: 1fr/,
  );
  assert.match(
    css,
    /\.unixExhibitGrid\s*\{[\s\S]*grid-template-columns: repeat\(2,/,
  );
  assert.match(
    css,
    /@media \(max-width: 650px\)[\s\S]*\.unixExhibitGrid\s*\{[\s\S]*grid-template-columns: 1fr/,
  );
  assert.match(css, /\.unixScreen\s*\{[\s\S]*overflow: auto/);
  assert.match(css, /\.terminalCursor\[data-active="true"\]/);
  assert.match(css, /\.sysvLine\s*\{[\s\S]*grid-template-columns:/);
  assert.match(css, /\.aptTransfer\s*\{/);
  assert.match(css, /\.terminalProgress\s*\{/);
  assert.match(
    css,
    /\.vanishedOsGrid\s*\{[\s\S]*grid-template-columns: minmax\(0, 1fr\)/,
  );
  assert.match(
    css,
    /@media \(max-width: 650px\)[\s\S]*\.vanishedOsGrid\s*\{[\s\S]*grid-template-columns: 1fr/,
  );
  assert.match(
    css,
    /\.vanishedLoadingGrid\s*\{[\s\S]*grid-template-columns: repeat\(3,/,
  );
  assert.match(
    css,
    /@media \(max-width: 1000px\)[\s\S]*\.vanishedLoadingGrid\s*\{[\s\S]*grid-template-columns: repeat\(2,/,
  );
  assert.match(
    css,
    /@media \(max-width: 650px\)[\s\S]*\.vanishedLoadingGrid\s*\{[\s\S]*grid-template-columns: 1fr/,
  );
  assert.match(css, /\.vanishedOsScreen\s*\{/);
  assert.match(css, /\.classicWatchCursor\[data-running="true"\]/);
  assert.match(css, /\.webosHistoricalPulse\[data-running="true"\]/);
  assert.match(css, /\.windowsMovingDots\[data-running="true"\]/);
  assert.match(css, /content-visibility: auto/);
});

test("System 1〜6のbutton構造と非スクロールgridを静的に維持する", async () => {
  const [component, css] = await Promise.all([
    readFile(new URL("app/components/MacintoshBirthExhibitRoom.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);
  assert.match(component, /<button key=\{label\} type="button" aria-pressed=\{selected === index\} onClick=\{\(\) => activate\(index, "click"\)\} onKeyDown=/);
  assert.match(component, /activate\(index, event\.key === "Enter" \? "enter" : "space"\)/);
  assert.match(component, /\["System 1", "System 2", "System 3", "System 4", "System 5", "System 6"\]/);
  assert.match(css, /\.macChoiceDemo>div \{ display:grid; grid-template-columns:repeat\(3,minmax\(0,1fr\)\); gap:8px; max-height:none; overflow:visible; overflow-y:visible; \}/);
  assert.match(css, /@media \(max-width:520px\) \{ \.macChoiceDemo>div \{ display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\);/);
  assert.doesNotMatch(css, /\.macChoiceDemo>div \{ max-height:92px; overflow:auto; \}/);
});

test("DOM ANIMATION ROOM を静的HTMLへ出力し、17操作のAPI体験を確認する", async () => {
  const [html, component, css] = await Promise.all([
    readFile(new URL("index.html", outputRoot), "utf8"),
    readFile(new URL("app/components/DomAnimationRoom.tsx", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);

  assert.match(html, /DOM ANIMATION ROOM/);
  assert.match(html, /17 操作デモ/);
  assert.match(html, /aria-controls="dom-animation-room-panel"/);
  assert.match(html, /id="dom-animation-room-panel"/);
  assert.equal((html.match(/class="domOperation"/g) ?? []).length, 17);

  for (const operationTitle of [
    "1. 要素を作って末尾へ追加",
    "2. 要素を先頭へ差し込む",
    "3. 任意位置へ差し込む",
    "4. 属性を付与して識別",
    "5. 一時属性を取り除く",
    "6. classList で状態を切り替える",
    "7. classList.toggle のループ",
    "8. style.setProperty で見た目を変更",
    "9. dataset で状態を保持",
    "10. textContent で表示文字列を更新",
    "11. querySelectorAll でまとめて操作",
    "12. closest で祖先をたどる",
    "13. contains で包含関係を確認",
    "14. cloneNode で複製",
    "15. replaceChildren でまとめて入れ替え",
    "16. addEventListener \/ removeEventListener",
    "17. scrollIntoView と座標取得",
  ]) {
    assert.match(html, new RegExp(operationTitle));
  }

  for (const api of [
    "createElement",
    "appendChild",
    "prepend",
    "insertBefore",
    "setAttribute",
    "classList",
    "scrollIntoView",
    "getBoundingClientRect",
    "dataset",
    "querySelectorAll",
    "closest",
    "contains",
    "cloneNode",
    "replaceChildren",
    "addEventListener",
  ]) {
    assert.match(html, new RegExp(api));
  }

  assert.match(component, /function usePrefersReducedMotion/);
  assert.match(component, /const domOperations: readonly DomOperation\[]/);
  assert.match(component, /id: "operation-17-scroll-and-rect"/);
  assert.match(component, /aria-hidden\s*=\s*\{!isOpen\}/);
  assert.match(component, /run\s*=\s*\(/);
  assert.match(component, /reset\s*=\s*\(/);
  assert.match(css, /\.roomCardDomAnimation/);
  assert.match(css, /\.domOperationsGrid/);
  assert.match(css, /\.domOperation/);
  assert.match(css, /\.domOperationStage/);
  assert.match(css, /@media \(max-width: 650px\)/);
});

test("既存ローディング標本の直下に、遅延生成するWAAPI標本ギャラリーを追加する", async () => {
  const [page, component, data, css] = await Promise.all([
    readFile(new URL("app/page.tsx", projectRoot), "utf8"),
    readFile(new URL("app/components/WaapiSampleGallery.tsx", projectRoot), "utf8"),
    readFile(new URL("app/data/waapiSamples.ts", projectRoot), "utf8"),
    readFile(new URL("app/globals.css", projectRoot), "utf8"),
  ]);

  assert.ok(page.indexOf("<WaapiSampleGallery />") > page.indexOf("</section>\n\n      <WaapiSampleGallery />"));
  assert.ok(page.indexOf("<WaapiSampleGallery />") < page.indexOf("<section className=\"roomCollection\""));
  assert.match(component, /aria-expanded=\{open\}/);
  assert.match(component, /open && <div id="waapi-gallery-panel"/);
  assert.match(component, /IntersectionObserver/);
  assert.match(component, /ResizeObserver/);
  assert.match(component, /function usePrefersReducedMotion/);
  assert.equal((component.match(/matchMedia/g) ?? []).length, 1);
  assert.match(component, /Animation Control Console/);
  for (const control of ["Play", "Pause", "Reverse", "Cancel", "Finish"]) assert.match(component, new RegExp(`>${control}<`));
  assert.match(component, /type="range"/);
  assert.match(component, /formatAnimationCode\(sample, reducedMotion\)/);
  assert.match(data, /export const waapiSamples/);
  assert.doesNotMatch(data, /Windows XP風 横移動セグメントローダー/);
  assert.doesNotMatch(data, /macOS風 待機インジケーター/);
  assert.match(data, /export const waapiSamples/);
  assert.match(data, /Rhythm PERFECT \/ GOOD \/ MISS/);
  assert.match(data, /Card Deal \/ Shuffle/);
  assert.match(data, /1990年代Web風 Marquee/);
  assert.doesNotMatch(data, /groups\.flatMap/);
  assert.match(data, /Treasure Chest Open/);
  assert.match(css, /\.waapiSampleGrid/);
  assert.match(css, /@media \(max-width: 340px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

test("BBS registered entries and stable fragment links exist in static export", async()=>{
 const html=await readFile(new URL("index.html",outputRoot),"utf8");
 const gallery=await readFile(new URL("dialup-bbs/index.html",outputRoot),"utf8");
 for(const id of ['03','04','05']){
   assert.equal((html.match(new RegExp('data-museum-id="bbs-'+id+'"','g'))??[]).length,1);
   assert.ok(html.includes('href="./dialup-bbs/index.html#bbs-'+id+'"'));
   assert.equal((gallery.match(new RegExp('data-work="'+id+'"','g'))??[]).length,1);
 }
 assert.match(gallery,/史料に着想を得た架空の教材/);
 const ansi=await readFile(new URL("dialup-bbs/ansi.html",outputRoot),"utf8");
 for(const id of ['06','07','08']){
   assert.equal((html.match(new RegExp('data-museum-id="bbs-'+id+'"','g'))??[]).length,1);
   assert.ok(html.includes('href="./dialup-bbs/ansi.html#bbs-'+id+'"'));
   assert.equal((ansi.match(new RegExp('data-work="'+id+'"','g'))??[]).length,1);
 }
 const communications=await readFile(new URL("dialup-bbs/communications.html",outputRoot),"utf8");
 for(const id of ['09','10','11','12']){
   assert.equal((html.match(new RegExp('data-museum-id="bbs-'+id+'"','g'))??[]).length,1);
   assert.ok(html.includes('href="./dialup-bbs/communications.html#bbs-'+id+'"'));
   assert.equal((communications.match(new RegExp('data-work="'+id+'"','g'))??[]).length,1);
 }
 for(const [id,file] of [['13','ripscrip.html'],['14','door-game.html']]){
   assert.equal((html.match(new RegExp('data-museum-id="bbs-'+id+'"','g'))??[]).length,1);
   assert.ok(html.includes('href="./dialup-bbs/'+file+'#bbs-'+id+'"'));
   const exhibit=await readFile(new URL('dialup-bbs/'+file,outputRoot),'utf8');
   assert.ok(exhibit.includes(id==='13'?'RIPscrip Graphical BBS':'BBS Door Games'));
   assert.match(exhibit,new RegExp('id="bbs-'+id+'"'));
 }
 assert.equal((html.match(/class="dialupBbsExhibit"/g)??[]).length,12);
});
