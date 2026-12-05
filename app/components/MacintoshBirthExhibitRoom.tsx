"use client";

import { useCallback, useEffect, useReducer, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import "../../public/exhibit-guide/exhibit-guide.css";
import { macintoshBirthExhibits, type MacintoshDemoType } from "../data/macintoshBirthExhibits";
import {
  adjustMacWindow, createMacWindows, MAC_WINDOW_DESKTOP, rectanglesOverlap, selectSystemChoice,
  SYSTEM_1_TO_6_CHOICES, updateMacWindows, type MacWindowMode, type MacWindowName, type SystemActivation,
} from "./macintosh-interaction-state";

type BootState = "off" | "diagnostic" | "happy" | "need-disk" | "loading" | "finder";
type Point = { x: number; y: number };
type Rect = Point & { width: number; height: number };

const bootCopy: Record<BootState, { label: string; note: string }> = {
  off: { label: "電源オフ", note: "電源投入後はROMから短い初期化へ進みます。" },
  diagnostic: { label: "起動診断", note: "メモリなどを短く初期化する、展示用に抽象化した段階です。" },
  happy: { label: "Happy Mac", note: "診断を通過し、OSを読み込める起動ディスクを探す状態です。" },
  "need-disk": { label: "?付きフロッピー", note: "故障ではありません。起動可能なシステムディスクを待っています。" },
  loading: { label: "システム読込", note: "挿入されたディスクからFinderを読む、短い展示上の読込表現です。" },
  finder: { label: "Finder", note: "System 1 / Finder 1.xを参考にした白黒デスクトップへ到達しました。" },
};

const exhibitContext: Partial<Record<MacintoshDemoType, string>> = {
  boot: "1984 / System 1の起動経路", history: "1984 / Finderの史実説明", disk: "1984 / 起動ディスク待ち", desktop: "1984 / System 1・Finder 1.x", window: "1984 / Finderウィンドウ部品", menu: "1984 / 常駐メニューバー", pointer: "1984 / 単一ボタンマウス", icons: "1984 / デスクトップメタファー", trash: "1984 / ゴミ箱メタファー", scroll: "1984 / Finderのスクロール操作", accessories: "1984 / Desk Accessory", paint: "1984 / MacPaintの直接描画", write: "1984 / MacWriteとWYSIWYG", fonts: "1984 / 初期Macintoshの英字書体", "pixel-icons": "1983–1984 / ピクセルアイコン設計", systems: "1984–1988 / System 1–6", multifinder: "1987 / MultiFinder", "system-seven": "1991 / System 7", balloon: "1991 / Balloon Help", machines: "1984–1990 / Macintosh機種", color: "1987 / Macintosh IIのカラー環境", sound: "1984– / UIフィードバック", transition: "1977–1991 / Apple IIからMacintoshへ",
};

function PixelFace() {
  return <span className="macPixelFace" data-state="happy" aria-label="Happy Mac風の正常起動記号"><i /><i /><b /></span>;
}
function QuestionDisk() { return <span className="macQuestionDisk" aria-label="起動可能なシステムディスクを待つ、はてな付きフロッピーディスク"><b>?</b><i /></span>; }
function Icon({ kind, label }: { kind: "disk" | "folder" | "file" | "trash"; label: string }) { return <span className={`macIcon macIcon-${kind}`} aria-hidden="true"><i /><b>{label}</b></span>; }

function BootDemo({ active, reduced }: { active: boolean; reduced: boolean }) {
  const [state, setState] = useState<BootState>("off");
  useEffect(() => {
    if (!active || reduced || !["diagnostic", "happy", "loading"].includes(state)) return;
    const next: Record<string, BootState> = { diagnostic: "happy", happy: "need-disk", loading: "finder" };
    const timer = window.setTimeout(() => setState(next[state]), state === "loading" ? 1000 : 600);
    return () => window.clearTimeout(timer);
  }, [active, reduced, state]);
  const power = () => setState(reduced ? "need-disk" : "diagnostic");
  return <div className="macDemo macAuthenticBoot" data-state={state}>
    <div className="macClassicScreen" role="img" aria-label={bootCopy[state].label}>
      {state === "off" && <span className="macScreenOff" />}{state === "diagnostic" && <span className="macDiagnostic">●<br />INITIALIZING MEMORY</span>}{state === "happy" && <PixelFace />}{state === "need-disk" && <QuestionDisk />}{state === "loading" && <><PixelFace /><span className="macLoadLines">SYSTEM<br />FINDER</span></>}{state === "finder" && <FinderSurface compact />}
    </div>
    <p className="macStateMeaning"><strong>{bootCopy[state].label}</strong>{bootCopy[state].note}</p>
    <div className="macControlRow"><button type="button" onClick={state === "off" ? power : () => setState("off")}>{state === "off" ? "電源を入れる" : "最初から再生"}</button>{state === "need-disk" && <button type="button" onClick={() => setState(reduced ? "finder" : "loading")}>システムディスクを挿入</button>}</div>
    <output aria-live="polite">起動状態: {bootCopy[state].label}</output>
  </div>;
}

function DiskDemo({ reduced }: { reduced: boolean }) { return <div className="macDemo macDiskWait"><p>?付きフロッピーと読込は、上の「Macintosh起動体験」で一続きに再生できます。</p><BootDemo active reduced={reduced} /></div>; }

function useWindowDrag(initial: Rect, bounds: { width: number; height: number }) {
  const [rect, setRect] = useState(initial); const drag = useRef<{ pointerX: number; pointerY: number; rect: Rect; mode: "move" | "grow" } | null>(null);
  const clamp = (next: Rect) => ({ ...next, x: Math.max(0, Math.min(bounds.width - Math.min(next.width, bounds.width), next.x)), y: Math.max(18, Math.min(bounds.height - Math.min(next.height, bounds.height), next.y)), width: Math.max(130, Math.min(bounds.width - Math.max(0, next.x), next.width)), height: Math.max(82, Math.min(bounds.height - Math.max(18, next.y), next.height)) });
  const start = (event: ReactPointerEvent<HTMLElement>, mode: "move" | "grow") => { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); drag.current = { pointerX: event.clientX, pointerY: event.clientY, rect, mode }; };
  const move = (event: ReactPointerEvent<HTMLElement>) => { const session = drag.current; if (!session) return; const dx = event.clientX - session.pointerX; const dy = event.clientY - session.pointerY; setRect(clamp(session.mode === "move" ? { ...session.rect, x: session.rect.x + dx, y: session.rect.y + dy } : { ...session.rect, width: session.rect.width + dx, height: session.rect.height + dy })); };
  return { rect, start, move, end: () => { drag.current = null; } };
}

type WindowControls = Pick<ReturnType<typeof useWindowDrag>, "start" | "move"> & {
  end: (event: ReactPointerEvent<HTMLElement>) => void;
  cancel?: (event: ReactPointerEvent<HTMLElement>) => void;
  growByKeyboard?: () => void;
};

function FinderWindow({ title, front, onFront, onClose, rect, controls, relative = false, children }: {
  title: string;
  front: boolean;
  onFront: () => void;
  onClose?: () => void;
  rect: Rect;
  controls?: WindowControls;
  relative?: boolean;
  children: React.ReactNode;
}) {
  const style = relative ? macWindowRectStyle(rect) : { left: rect.x, top: rect.y, width: rect.width, height: rect.height };
  return (
    <section className="macFinderWindow" aria-label={title} data-front={front} style={{ ...style, zIndex: front ? 3 : 1 }}
      onPointerDown={relative ? undefined : onFront}
      onClick={relative ? (event) => {
        // The handles commit their own changes. A tap on the body commits on click, after a possible scroll.
        if (event.target instanceof Element && !event.target.closest(".macFinderTitle, .macGrowBox")) onFront();
      } : undefined}>
      <header className="macFinderTitle" onPointerDown={(event) => controls?.start(event, "move")} onPointerMove={controls?.move} onPointerUp={controls?.end} onPointerCancel={controls?.cancel} onLostPointerCapture={controls?.cancel}>
        <button type="button" aria-label={`${title}を閉じる`} className="macCloseBox" onPointerDown={(event) => event.stopPropagation()} onClick={onClose}>×</button>
        <b>{title}</b>
      </header>
      <div className="macFinderContents">{children}</div>
      <div className="macScrollRail" aria-hidden="true"><i /></div>
      {controls && <button type="button" className="macGrowBox" aria-label={`${title}のサイズを変更`} onPointerDown={(event) => controls.start(event, "grow")} onPointerMove={controls.move} onPointerUp={controls.end} onPointerCancel={controls.cancel} onLostPointerCapture={controls.cancel} onClick={(event) => { if (event.detail === 0) controls.growByKeyboard?.(); }}>◢</button>}
    </section>
  );
}

function FinderSurface({ compact = false, color = false }: { compact?: boolean; color?: boolean }) {
  const [selected, setSelected] = useState("Macintosh HD"); const [open, setOpen] = useState<"folder" | "file" | "about" | "calculator" | null>(null); const [menu, setMenu] = useState<"apple" | "file" | "edit" | "view" | "special" | null>(null); const [waiting, setWaiting] = useState(false); const [fileState, setFileState] = useState<"desktop" | "trash" | "removed">("desktop"); const [trashOpen, setTrashOpen] = useState(false); const [view, setView] = useState("By Icon"); const [filePoint, setFilePoint] = useState<Point>({ x: 132, y: 90 }); const fieldRef = useRef<HTMLDivElement>(null); const trashRef = useRef<HTMLDivElement>(null);
  const fileDrag = useRef<{ pointerId: number; target: HTMLButtonElement; start: Point; origin: Point; size: { width: number; height: number }; moved: boolean } | null>(null);
  // State drives the lid animation; the ref is updated synchronously for the final drop decision.
  const isOverTrashRef = useRef(false);
  useEffect(() => { const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMenu(null); }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, []);
  const controls = useWindowDrag({ x: compact ? 10 : 34, y: compact ? 28 : 46, width: compact ? 132 : 230, height: compact ? 82 : 142 }, { width: compact ? 154 : 330, height: compact ? 105 : 220 });
  const run = (action: () => void) => { if (waiting) return; setWaiting(true); window.setTimeout(() => { action(); setWaiting(false); }, 700); };
  const activate = (id: string) => { setSelected(id); if (id === "System Folder") run(() => setOpen("folder")); if (id === "Read Me") run(() => setOpen("file")); };
  const setOverTrash = (overTrash: boolean) => { isOverTrashRef.current = overTrash; setTrashOpen(overTrash); };
  const fileDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (waiting) return;
    const fileRect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    fileDrag.current = { pointerId: event.pointerId, target: event.currentTarget, start: { x: event.clientX, y: event.clientY }, origin: filePoint, size: { width: fileRect.width, height: fileRect.height }, moved: false };
    setOverTrash(false);
    setSelected("Read Me");
  };
  const fileMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = fileDrag.current; const field = fieldRef.current; const trash = trashRef.current?.getBoundingClientRect();
    if (!drag || !field) return;
    const fieldRect = field.getBoundingClientRect();
    const next = { x: Math.max(0, Math.min(field.clientWidth - drag.size.width, drag.origin.x + event.clientX - drag.start.x)), y: Math.max(0, Math.min(field.clientHeight - drag.size.height, drag.origin.y + event.clientY - drag.start.y)) };
    drag.moved = drag.moved || Math.abs(next.x - drag.origin.x) > 4 || Math.abs(next.y - drag.origin.y) > 4;
    setFilePoint(next);
    const fileRect = { left: fieldRect.left + next.x, right: fieldRect.left + next.x + drag.size.width, top: fieldRect.top + next.y, bottom: fieldRect.top + next.y + drag.size.height };
    setOverTrash(Boolean(trash && rectanglesOverlap(fileRect, trash)));
  };
  const finishFileDrag = (cancelled = false) => {
    const drag = fileDrag.current;
    if (!drag) { setOverTrash(false); return; }
    const shouldMoveToTrash = !cancelled && drag.moved && isOverTrashRef.current;
    fileDrag.current = null;
    setOverTrash(false);
    if (drag.target.hasPointerCapture(drag.pointerId)) drag.target.releasePointerCapture(drag.pointerId);
    if (shouldMoveToTrash) run(() => setFileState("trash"));
  };
  const icons = [{ id: "Macintosh HD", kind: "disk" as const }, { id: "System Folder", kind: "folder" as const }];
  return <div className="macFinderSurface" data-compact={compact} data-color={color} data-waiting={waiting}>
    <div className="macFinderMenuBar" onPointerDown={() => menu && setMenu(null)}><button type="button" aria-label="Appleメニュー" aria-expanded={menu === "apple"} onPointerDown={(event) => event.stopPropagation()} onClick={() => setMenu(menu === "apple" ? null : "apple")}>◆</button><b>Finder</b>{(["file", "edit", "view", "special"] as const).map((name) => <button key={name} type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => setMenu(menu === name ? null : name)}>{name[0].toUpperCase() + name.slice(1)}</button>)}{menu && <div className="macAppleMenu" onPointerDown={(event) => event.stopPropagation()}>{menu === "apple" && <><button type="button" onClick={() => { setOpen("about"); setMenu(null); }}>About This Finder</button><button type="button" onClick={() => { setOpen("calculator"); setMenu(null); }}>Calculator</button></>}{menu === "file" && <button type="button" onClick={() => { activate(selected); setMenu(null); }}>Open</button>}{menu === "edit" && <button type="button" onClick={() => { setSelected("Read Me"); setMenu(null); }}>Select Read Me</button>}{menu === "view" && <button type="button" onClick={() => { setView("By Icon"); setMenu(null); }}>By Icon</button>}{menu === "special" && <button type="button" disabled={fileState !== "trash"} onClick={() => { setFileState("removed"); setMenu(null); }}>Empty Trash</button>}</div>}</div>
    <div className="macDesktopField" ref={fieldRef}>{icons.map((icon) => <button key={icon.id} type="button" disabled={waiting} className="macDesktopItem" aria-pressed={selected === icon.id} onClick={() => setSelected(icon.id)} onDoubleClick={() => activate(icon.id)} onKeyDown={(event) => { if (event.key === "Enter") activate(icon.id); }}><Icon kind={icon.kind} label={icon.id} /></button>)}
      {fileState === "desktop" && <button type="button" disabled={waiting} className="macDesktopItem macDraggableFile" style={{ left: `${filePoint.x}px`, top: `${filePoint.y}px` }} aria-pressed={selected === "Read Me"} onPointerDown={fileDown} onPointerMove={fileMove} onPointerUp={() => finishFileDrag()} onPointerCancel={() => finishFileDrag(true)} onLostPointerCapture={() => finishFileDrag()} onDoubleClick={() => activate("Read Me")} onKeyDown={(event) => { if (event.key === "Enter") activate("Read Me"); }}><Icon kind="file" label="Read Me" /></button>}
      <div ref={trashRef} className="macDesktopItem macTrashTarget" data-open={trashOpen}><Icon kind="trash" label="Trash" /></div>
      {open && <FinderWindow title={open === "folder" ? "System Folder" : open === "about" ? "About This Finder" : open === "calculator" ? "Calculator" : "Read Me"} front onFront={() => undefined} onClose={() => setOpen(null)} rect={controls.rect} controls={controls}><p>{open === "folder" ? "System · Finder · Fonts" : open === "about" ? "Finder 1.x style reconstruction" : open === "calculator" ? "12 + 7 = 19" : "Welcome to Macintosh"}</p></FinderWindow>}{waiting && <span className="macWatchCursor" aria-label="処理中の腕時計カーソル"><i /></span>}
    </div><output className="macFinderStatus" aria-live="polite">{waiting ? "腕時計カーソル: 処理中" : fileState === "trash" ? "Read Me はゴミ箱内" : fileState === "removed" ? "Read Me は完全に削除されました" : `${selected} / ${view} ${open ? "OPEN" : "SELECTED"}`}</output>{fileState === "trash" && <button type="button" onClick={() => { setFileState("desktop"); setFilePoint({ x: 132, y: 90 }); }}>Read Meを復元</button>}<small>メニュー、アイコン、ゴミ箱は一つのFinder状態を共有します。Escapeでメニューを閉じます。</small>
  </div>;
}

function FinderDemo() { return <div className="macDemo macFinderExhibit"><FinderSurface /><p>System 1 / Finder 1.xを参考に、メニューバー、白黒デスクトップ、アイコン選択、ダブルクリック、腕時計カーソル、直接的なゴミ箱操作を独自に再構成しています。</p></div>; }
function macWindowRectStyle(rect: Rect) {
  const { width, height } = MAC_WINDOW_DESKTOP;
  return { left: `${rect.x / width * 100}%`, top: `${rect.y / height * 100}%`, width: `${rect.width / width * 100}%`, height: `${rect.height / height * 100}%` };
}

type WindowDrag = {
  name: MacWindowName;
  pointerId: number;
  target: HTMLElement;
  mode: MacWindowMode;
  origin: Point;
  scale: Point;
  rect: Rect;
};

function windowDragDelta(event: ReactPointerEvent<HTMLElement>, drag: WindowDrag) {
  return { dx: (event.clientX - drag.origin.x) * drag.scale.x, dy: (event.clientY - drag.origin.y) * drag.scale.y };
}

const windowNames = ["Read Me", "Calculator"] as const;
const windowSteps = [
  { label: "←", name: "左へ移動", mode: "move", dx: -16, dy: 0 },
  { label: "↑", name: "上へ移動", mode: "move", dx: 0, dy: -12 },
  { label: "↓", name: "下へ移動", mode: "move", dx: 0, dy: 12 },
  { label: "→", name: "右へ移動", mode: "move", dx: 16, dy: 0 },
  { label: "拡大", name: "拡大", mode: "grow", dx: 16, dy: 12 },
  { label: "縮小", name: "縮小", mode: "grow", dx: -16, dy: -12 },
] as const;

function WindowDemo({ active }: { active: boolean }) {
  const [state, dispatch] = useReducer(updateMacWindows, undefined, createMacWindows);
  const [preview, setPreview] = useState<Rect | null>(null);
  const desktop = useRef<HTMLDivElement>(null);
  const drag = useRef<WindowDrag | null>(null);
  const toggleButtons = useRef<Partial<Record<MacWindowName, HTMLButtonElement>>>({});
  const front = state.order.at(-1);

  const clearDrag = useCallback(() => {
    const session = drag.current;
    if (!session) return;
    drag.current = null;
    if (session.target.hasPointerCapture(session.pointerId)) session.target.releasePointerCapture(session.pointerId);
    return session;
  }, []);
  const cancelDrag = useCallback(() => {
    const session = clearDrag();
    if (!session) return;
    setPreview(null);
    dispatch({ type: "cancel", name: session.name });
  }, [clearDrag]);

  useEffect(() => {
    if (!active) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") cancelDrag(); };
    const visibility = () => { if (document.hidden) cancelDrag(); };
    window.addEventListener("keydown", escape);
    window.addEventListener("pagehide", cancelDrag);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelDrag();
      window.removeEventListener("keydown", escape);
      window.removeEventListener("pagehide", cancelDrag);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [active, cancelDrag]);

  function controlsFor(name: MacWindowName): WindowControls {
    return {
      start(event, mode) {
        event.stopPropagation();
        const surface = desktop.current;
        if (!active || !event.isPrimary || event.button !== 0 || drag.current || !surface?.clientWidth || !surface.clientHeight) return;
        event.preventDefault();
        const rect = state.rectangles[name];
        const target = event.currentTarget;
        target.setPointerCapture(event.pointerId);
        drag.current = {
          name, rect, mode, target, pointerId: event.pointerId,
          origin: { x: event.clientX, y: event.clientY },
          scale: { x: MAC_WINDOW_DESKTOP.width / surface.clientWidth, y: MAC_WINDOW_DESKTOP.height / surface.clientHeight },
        };
      },
      move(event) {
        const session = drag.current;
        if (session?.pointerId !== event.pointerId || session.target !== event.currentTarget) return;
        const { dx, dy } = windowDragDelta(event, session);
        if (dx || dy) setPreview(adjustMacWindow(session.rect, session.mode, dx, dy));
        else setPreview(null);
      },
      end(event) {
        const session = drag.current;
        if (session?.pointerId !== event.pointerId || session.target !== event.currentTarget) return;
        if (!active) { cancelDrag(); return; }
        const delta = windowDragDelta(event, session);
        clearDrag();
        setPreview(null);
        if (!delta.dx && !delta.dy) dispatch({ type: "front", name });
        else dispatch({ type: "geometry", name, mode: session.mode, ...delta });
      },
      cancel(event) {
        const session = drag.current;
        if (session?.pointerId !== event.pointerId || session.target !== event.currentTarget) return;
        if (event.type === "lostpointercapture" && session.target.hasPointerCapture(event.pointerId)) return;
        cancelDrag();
      },
      growByKeyboard() {
        if (!drag.current) dispatch({ type: "geometry", name, mode: "grow", dx: 16, dy: 12 });
      },
    };
  }

  const toggleWindow = (name: MacWindowName) => {
    cancelDrag();
    dispatch({ type: "toggle", name });
  };

  return (
    <div className="macWindowLesson">
      <div className="macDemo macWindowExhibit" ref={desktop} role="group" aria-label="二つの窓の重なり">
        {windowNames.filter((name) => state.order.includes(name)).map((name) => (
          <FinderWindow key={name} title={name} front={front === name} relative rect={state.rectangles[name]} controls={controlsFor(name)}
            onFront={() => { if (!drag.current) dispatch({ type: "front", name }); }}
            onClose={() => { toggleWindow(name); toggleButtons.current[name]?.focus(); }}>
            <p>{name === "Read Me" ? "タイトルバーを掴んで移動します。" : "12 + 7 = 19"}</p>
          </FinderWindow>
        ))}
        {active && preview && <div className="macWindowPreview" style={macWindowRectStyle(preview)} aria-hidden="true" />}
      </div>
      <section className="exhibit-guide macWindowGuide" aria-labelledby="mac-window-guide-title">
        <h5 id="mac-window-guide-title">窓を操作すると何が変わるか</h5>
        <p role="status">{state.explanation}</p>
        <p>前面: {front ?? "なし"} ／ 背面: {state.order.length > 1 ? state.order[0] : "なし"}</p>
        {front && <p>{front}の位置 ({state.rectangles[front].x}, {state.rectangles[front].y}) ／ 大きさ {state.rectangles[front].width} × {state.rectangles[front].height}</p>}
      </section>
      <div className="macWindowActions" role="group" aria-label="ウィンドウの前面化と開閉">
        {windowNames.map((name) => {
          const open = state.order.includes(name);
          return <div key={name}>
            <button type="button" disabled={!open} aria-pressed={front === name} onClick={() => { cancelDrag(); dispatch({ type: "front", name }); }}>{name}を前面へ</button>
            <button type="button" ref={(button) => { if (button) toggleButtons.current[name] = button; else delete toggleButtons.current[name]; }} onClick={() => toggleWindow(name)}>{name}を{open ? "閉じる" : "開く"}</button>
          </div>;
        })}
      </div>
      <div className="macWindowActions" role="group" aria-label="前面のウィンドウの移動とサイズ変更">
        {windowSteps.map(({ label, name, ...step }) => <button type="button" key={name} aria-label={`前面の窓を${name}`} disabled={!front} onClick={() => { if (front) { cancelDrag(); dispatch({ type: "geometry", name: front, ...step }); } }}>{label}</button>)}
        <button type="button" onClick={() => { clearDrag(); setPreview(null); dispatch({ type: "reset" }); }}>窓を初期状態に戻す</button>
      </div>
      <p className="macWindowAid">点線は確定前の位置と大きさです。Escapeで取り消せます。画面下のボタンは展示用の操作補助です。</p>
    </div>
  );
}

function PointerDemo() { const [position, setPosition] = useState<Point>({ x: 118, y: 62 }); const [log, setLog] = useState("矢印で対象を押し、縦横へドラッグできます。"); const drag = useRef<{ x: number; y: number; start: Point } | null>(null); const down = (event: ReactPointerEvent<HTMLButtonElement>) => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, start: position }; setLog("単一ボタンを押下中"); }; const move = (event: ReactPointerEvent<HTMLButtonElement>) => { const current = drag.current; if (!current) return; setPosition({ x: Math.max(10, Math.min(250, current.start.x + event.clientX - current.x)), y: Math.max(10, Math.min(140, current.start.y + event.clientY - current.y)) }); }; return <div className="macDemo macPointerExhibit"><span className="macMouseSketch" aria-hidden="true">●</span><button type="button" className="macPointerTarget" style={{ left: `${position.x}px`, top: `${position.y}px` }} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; setLog(`移動: X ${position.x}px / Y ${position.y}px`); }}><span>↖</span> DRAG</button><p>1984年のMacintoshは、矢印ポインタと単一ボタンマウスで対象を直接扱う入口をつくりました。</p><output aria-live="polite">{log}</output></div>; }
function ScrollDemo() { const [value, setValue] = useState(0); return <div className="macDemo macScrollExhibit"><div className="macTextViewport">{Array.from({ length: 11 }, (_, i) => <p key={i} style={{ transform: `translateY(-${value}px)` }}>LINE {String(i + 1).padStart(2, "0")} / A DOCUMENT EXTENDS BEYOND THE WINDOW</p>)}</div><div className="macClassicScrollbar"><button type="button" onClick={() => setValue(Math.max(0, value - 20))}>▲</button><input type="range" aria-label="スクロール位置" min="0" max="100" value={value} onChange={(event) => setValue(Number(event.target.value))} /><button type="button" onClick={() => setValue(Math.min(100, value + 20))}>▼</button></div></div>; }
function AccessoriesDemo() { const [tool, setTool] = useState("Calculator"); return <div className="macDemo macAccessoryExhibit"><div className="macClassicMenu">{["Calculator", "Clock", "Scrapbook"].map((item) => <button type="button" key={item} onClick={() => setTool(item)}>{item}</button>)}</div><section><b>{tool}</b><p>{tool === "Calculator" ? "12 + 7 = 19" : tool === "Clock" ? "10:35" : "A clipped note"}</p></section></div>; }

function PaintDemo() {
  type PaintSnapshot = { image: ImageData; selection: Rect | null };
  const initialSelection: Rect = { x: 166, y: 96, width: 18, height: 18 };
  const canvas = useRef<HTMLCanvasElement>(null); const [erase, setErase] = useState(false); const [select, setSelect] = useState(false); const [selection, setSelection] = useState<Rect | null>(initialSelection); const [undoCount, setUndoCount] = useState(0); const history = useRef<PaintSnapshot[]>([]); const drawing = useRef(false); const selectStart = useRef<Point | null>(null); const moveStart = useRef<{ pointer: Point; selection: Rect; base: ImageData; content: ImageData } | null>(null);
  const sample = () => { const ctx = canvas.current?.getContext("2d"); const surface = canvas.current; if (!ctx || !surface) return; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, surface.width, surface.height); ctx.fillStyle = "#000"; ctx.fillRect(118, 82, 74, 50); ctx.fillRect(110, 68, 90, 14); ctx.fillRect(132, 98, 14, 34); ctx.fillStyle = "#fff"; ctx.fillRect(168, 98, 12, 12); ctx.strokeStyle = "#000"; ctx.strokeRect(167, 97, 14, 14); }; useEffect(() => { sample(); }, []);
  const point = (event: ReactPointerEvent<HTMLCanvasElement>) => { const surface = canvas.current!; const rect = surface.getBoundingClientRect(); return { x: (event.clientX - rect.left) * surface.width / rect.width, y: (event.clientY - rect.top) * surface.height / rect.height }; };
  const draw = (event: ReactPointerEvent<HTMLCanvasElement>) => { const surface = canvas.current; const context = surface?.getContext("2d"); if (!surface || !context) return; const p = point(event); context.fillStyle = erase ? "#fff" : "#000"; context.fillRect(p.x - 2, p.y - 2, 4, 4); };
  const snapshot = () => { const surface = canvas.current; const context = surface?.getContext("2d"); if (surface && context) { history.current.push({ image: context.getImageData(0, 0, surface.width, surface.height), selection }); setUndoCount(history.current.length); } };
  const selectDown = (event: ReactPointerEvent<HTMLCanvasElement>) => { const p = point(event); event.currentTarget.setPointerCapture(event.pointerId); selectStart.current = p; setSelection({ x: p.x, y: p.y, width: 1, height: 1 }); };
  return <div className="macDemo macPaintExhibit"><p><strong>点線枠をドラッグして、白抜きの窓を動かしてください。</strong></p><div className="macControlRow"><button type="button" aria-pressed={!erase && !select} onClick={() => { setErase(false); setSelect(false); }}>ペン</button><button type="button" aria-pressed={erase} onClick={() => { setErase(true); setSelect(false); }}>消しゴム</button><button type="button" aria-pressed={select} onClick={() => setSelect(true)}>矩形選択</button><button type="button" onClick={() => setSelection(null)}>選択解除</button><button type="button" onClick={() => { snapshot(); const ctx = canvas.current?.getContext("2d"); const surface = canvas.current; if (ctx && surface) { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, surface.width, surface.height); } }}>塗りつぶし</button><button type="button" onClick={() => { sample(); setSelection(initialSelection); setErase(false); setSelect(false); drawing.current = false; selectStart.current = null; moveStart.current = null; history.current = []; setUndoCount(0); }}>最初のサンプルへ戻す</button><button type="button" disabled={undoCount === 0} onClick={() => { const previous = history.current.pop(); const ctx = canvas.current?.getContext("2d"); if (ctx && previous) { ctx.putImageData(previous.image, 0, 0); setSelection(previous.selection); setUndoCount(history.current.length); } }}>Undo</button></div><div className="macPaintStage"><canvas ref={canvas} width="480" height="188" aria-label="MacPaintを参考にした白黒描画面" onPointerDown={(event) => { if (select) { selectDown(event); return; } snapshot(); drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId); draw(event); }} onPointerMove={(event) => { if (selectStart.current) { const p = point(event); const start = selectStart.current; setSelection({ x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), width: Math.abs(p.x - start.x), height: Math.abs(p.y - start.y) }); } else if (drawing.current) draw(event); }} onPointerUp={() => { drawing.current = false; selectStart.current = null; }} />{selection && <><button type="button" className="macPaintSelection" style={{ left: `${selection.x / 480 * 100}%`, top: `${selection.y / 188 * 100}%`, width: `${selection.width / 480 * 100}%`, height: `${selection.height / 188 * 100}%` }} aria-label="選択した窓をドラッグして移動" onPointerDown={(event) => { const ctx = canvas.current?.getContext("2d"); const surface = canvas.current; if (!ctx || !surface) return; snapshot(); event.currentTarget.setPointerCapture(event.pointerId); moveStart.current = { pointer: { x: event.clientX, y: event.clientY }, selection, base: ctx.getImageData(0, 0, surface.width, surface.height), content: ctx.getImageData(selection.x, selection.y, selection.width, selection.height) }; }} onPointerMove={(event) => { const move = moveStart.current; const ctx = canvas.current?.getContext("2d"); const surface = canvas.current; if (!move || !ctx || !surface) return; const rect = surface.getBoundingClientRect(); const x = Math.max(0, Math.min(surface.width - move.selection.width, move.selection.x + (event.clientX - move.pointer.x) * surface.width / rect.width)); const y = Math.max(0, Math.min(surface.height - move.selection.height, move.selection.y + (event.clientY - move.pointer.y) * surface.height / rect.height)); ctx.putImageData(move.base, 0, 0); ctx.fillStyle = "#fff"; ctx.fillRect(move.selection.x, move.selection.y, move.selection.width, move.selection.height); ctx.putImageData(move.content, x, y); setSelection({ ...move.selection, x, y }); }} onPointerUp={() => { moveStart.current = null; }} /><span className="macPaintDragHint" style={{ left: `${(selection.x + selection.width + 6) / 480 * 100}%`, top: `${Math.max(0, selection.y - 13) / 188 * 100}%` }}>この点線枠をドラッグ</span></>}</div><p>動く破線は、いま移動またはコピーできる部分を囲む印です。蟻の列のように流れて見えるため「蟻の行進」と呼ばれます。</p></div>;
}

const fontFamilies: Record<string, string> = { Chicago: "Arial Black, Arial, sans-serif", Geneva: "Arial, sans-serif", Monaco: "ui-monospace, monospace", "New York": "Georgia, serif" };
function FontDemo() { const [font, setFont] = useState("Chicago"); const sample = "Welcome to Macintosh\nThe quick brown fox jumps over the lazy dog."; return <div className="macDemo macFontExhibit"><div className="macControlRow">{Object.keys(fontFamilies).map((name) => <button type="button" key={name} aria-pressed={font === name} onClick={() => setFont(name)}>{name}</button>)}</div><pre style={{ fontFamily: fontFamilies[font] }}>{sample}</pre><small>英字の比較を主目的にしています。表示書体は現代フォントによる近似で、日本語は当時の標準英字フォントとは別の代替表示です。</small></div>; }
function MacWriteDemo() { const [size, setSize] = useState(12); const [bold, setBold] = useState(false); const [printed, setPrinted] = useState(false); return <div className="macDemo macWriteExhibit"><div className="macWriteRuler">0　　　　1　　　　2　　　　3</div><div className="macControlRow"><button type="button" aria-pressed={bold} onClick={() => setBold((value) => !value)}>B</button><button type="button" onClick={() => setSize((value) => Math.min(18, value + 1))}>大きく</button><button type="button" onClick={() => setSize((value) => Math.max(9, value - 1))}>小さく</button><button type="button" onClick={() => setPrinted(true)}>Print…</button></div><p contentEditable suppressContentEditableWarning style={{ fontSize: `${size}px`, fontWeight: bold ? 700 : 400 }}>MacWrite is a WYSIWYG word processor. Select, arrange, and print the document as you see it.</p><output>{printed ? "PRINTING — 表示した組版を印刷へ渡す考え方" : "MacWrite (1984): 画面上の文書を印刷結果へ近づける"}</output></div>; }
function PixelIconsDemo() { const [pixels, setPixels] = useState(() => new Set([18, 21, 37, 42, 50, 53, 68, 69, 70, 71, 84, 87, 101, 102])); return <div className="macDemo macPixelDemo"><div>{Array.from({ length: 256 }, (_, index) => <button type="button" key={index} aria-label={`ピクセル ${index + 1}`} aria-pressed={pixels.has(index)} onClick={() => setPixels((current) => { const next = new Set(current); if (next.has(index)) next.delete(index); else next.add(index); return next; })} />)}</div><p>16 × 16 / 独自図案。実在アイコンの複製ではありません。</p></div>; }
export function ChoiceDemo({ labels, note, years, preview }: { labels: readonly string[]; note: readonly string[]; years?: readonly string[]; preview?: readonly string[] }) {
  const [selected, setSelected] = useState(0);
  const isSystemHistory = labels.length === 6 && labels[0] === "System 1" && labels[5] === "System 6";
  const visibleYears = years ?? (isSystemHistory ? SYSTEM_1_TO_6_CHOICES.map((choice) => choice.year) : undefined);
  const visibleNote = isSystemHistory ? SYSTEM_1_TO_6_CHOICES.map((choice) => choice.note) : note;
  const visiblePreview = preview ?? (isSystemHistory ? SYSTEM_1_TO_6_CHOICES.map((choice) => choice.preview) : undefined);
  const activate = (index: number, activation: SystemActivation) => setSelected((current) => isSystemHistory ? selectSystemChoice(current, index, activation) : index);
  return <div className="macDemo macChoiceDemo" data-system={labels[selected]}>
    <div>{labels.map((label, index) => <button key={label} type="button" aria-pressed={selected === index} onClick={() => activate(index, "click")} onKeyDown={(event) => { if (!isSystemHistory || (event.key !== "Enter" && event.key !== " ")) return; event.preventDefault(); activate(index, event.key === "Enter" ? "enter" : "space"); }}>{label}</button>)}</div>
    <output aria-live="polite"><strong>{labels[selected]}</strong>{visibleYears && <span className="macSystemYear">{visibleYears[selected]}</span>}<span>{visibleNote[selected]}</span></output>
    {visiblePreview && <div className="macSystemPreview" role="img" aria-label={`${labels[selected]}の簡略プレビュー`} data-system={labels[selected]}><span className="macFinderMenuBar"><b>Finder</b><i>{visiblePreview[selected]}</i></span><span className="macSystemPreviewDesktop"><i /><b>{labels[selected]}</b></span></div>}
  </div>;
}
function MultiFinderDemo() { const [front, setFront] = useState<"MacWrite" | "Clock">("MacWrite"); const [tick, setTick] = useState(0); useEffect(() => { const timer = window.setInterval(() => setTick((value) => value + 1), front === "Clock" ? 700 : 2400); return () => window.clearInterval(timer); }, [front]); return <div className="macDemo macMultiFinderExhibit"><div className="macFinderMenuBar"><b>{front}</b><span>{front === "MacWrite" ? "File Edit Font Style" : "File Edit View"}</span></div><FinderWindow title="MacWrite" front={front === "MacWrite"} onFront={() => setFront("MacWrite")} rect={{ x: 16, y: 38, width: 195, height: 118 }}><p>Document editing</p></FinderWindow><FinderWindow title="Clock" front={front === "Clock"} onFront={() => setFront("Clock")} rect={{ x: 136, y: 76, width: 124, height: 76 }}><p>10:{String(35 + tick).padStart(2, "0")}</p></FinderWindow><output>MultiFinder (1987): 協調的マルチタスクの簡略展示。前面アプリによりメニューが変わり、前面処理中は背景時計の更新を遅くしています。</output></div>; }
function BalloonDemo() { const [tip, setTip] = useState("要素を選ぶと説明が出ます。"); const parts = [["□", "閉じるボックス"], ["▤", "タイトルバー"], ["◢", "Grow box"]]; return <div className="macDemo macBalloonDemo"><div>{parts.map(([label, text]) => <button type="button" key={label} onFocus={() => setTip(text)} onPointerEnter={() => setTip(text)} onClick={() => setTip(text)}>{label}</button>)}</div><output role="status">{tip}: 操作部品をその場で説明するSystem 7のBalloon Helpを参考にしています。</output></div>; }
function ColorDemo() { const [color, setColor] = useState(false); return <div className="macDemo macColorComparison"><FinderSurface color={color} /><p><strong>{color ? "初期カラーMac環境" : "1-bit白黒"}</strong>{color ? "Macintosh II（1987）以降のカラー表示を、アイコン・警告・選択の識別用途として独自に比較しています。System 7とは混同しません。" : "初代Macintoshの白黒表示を参考にしています。"}</p><button type="button" aria-pressed={color} onClick={() => setColor((value) => !value)}>{color ? "1-bit白黒へ" : "Macintosh IIカラーへ"}</button></div>; }
function SoundDemo() { const play = () => { const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext; const context = new Ctor(); const oscillator = context.createOscillator(); const gain = context.createGain(); oscillator.frequency.value = 320; gain.gain.setValueAtTime(.03, context.currentTime); gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .16); oscillator.connect(gain).connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + .17); oscillator.addEventListener("ended", () => void context.close()); }; return <div className="macDemo macSoundDemo"><p>実機起動音は使いません。ボタンでは独自合成の短い合図だけを鳴らします。</p><button type="button" onClick={play}>独自の合図</button></div>; }
function TransitionDemo() { const [gui, setGui] = useState(50); return <div className="macDemo macTransitionDemo"><div><section style={{ opacity: (100 - gui) / 100 + .25 }}><strong>APPLE II</strong><code>&gt; LIST<br />10 PRINT &quot;HELLO&quot;<br />&gt; RUN</code></section><span>→</span><section style={{ opacity: gui / 100 + .25 }}><strong>MACINTOSH</strong><FinderSurface compact /></section></div><input type="range" min="0" max="100" value={gui} onChange={(event) => setGui(Number(event.target.value))} aria-label="文字操作からGUI操作への変化" /><a href="#apple-early-room-title" aria-label="AppleⅠ/AppleⅡ展示室へ戻る">AppleⅠ/AppleⅡ展示室へ戻る</a></div>; }

function ExhibitDemo({ type, active, reduced }: { type: MacintoshDemoType; active: boolean; reduced: boolean }) { switch (type) { case "boot": return <BootDemo active={active} reduced={reduced} />; case "disk": return <DiskDemo reduced={reduced} />; case "desktop": return <FinderDemo />; case "history": case "menu": case "icons": case "trash": return <div className="macDemo"><p>この部品は、主展示「Finderで直接操作する」で実際に操作できます。</p></div>; case "window": return <WindowDemo active={active} />; case "pointer": return <PointerDemo />; case "scroll": return <ScrollDemo />; case "accessories": return <AccessoriesDemo />; case "paint": return <PaintDemo />; case "write": return <MacWriteDemo />; case "fonts": return <FontDemo />; case "pixel-icons": return <PixelIconsDemo />; case "systems": return <ChoiceDemo labels={["System 1", "System 2", "System 3", "System 4", "System 5", "System 6"]} note={["Finderと単一アプリの直接操作", "Finder操作の整備", "階層ファイルの改善", "大きな記憶装置への対応", "1987年のMultiFinder導入。画面は展示用の簡略化です。", "安定した日常環境。System 5/6の詳細差は展示上簡略化しています。"]} />; case "multifinder": return <MultiFinderDemo />; case "system-seven": return <ChoiceDemo labels={["Color UI", "Alias", "Balloon Help", "MultiFinder"]} note={["System 7のカラーUI。1987年のMacintosh IIカラー化とは年代を分けて扱います。", "別の場所の項目への参照", "画面上で操作を説明", "協調的マルチタスクを扱いやすくした環境"]} />; case "balloon": return <BalloonDemo />; case "machines": return <ChoiceDemo labels={["Macintosh 128K", "Macintosh 512K", "Macintosh Plus", "Macintosh SE", "Macintosh II", "Macintosh Classic"]} note={["GUIの入口", "メモリの余裕", "SCSIと拡張性", "内蔵ストレージ", "1987年のカラーMac", "一体型Macの再普及"]} />; case "color": return <ColorDemo />; case "sound": return <SoundDemo />; case "transition": return <TransitionDemo />; } }

export default function MacintoshBirthExhibitRoom() { const [open, setOpen] = useState(false); const [visible, setVisible] = useState(true); const [reduced, setReduced] = useState(false); const toggleRef = useRef<HTMLButtonElement>(null); useEffect(() => { const media = window.matchMedia("(prefers-reduced-motion: reduce)"); const update = () => setReduced(media.matches); const visibility = () => setVisible(document.visibilityState === "visible"); update(); visibility(); media.addEventListener("change", update); document.addEventListener("visibilitychange", visibility); return () => { media.removeEventListener("change", update); document.removeEventListener("visibilitychange", visibility); }; }, []); const close = () => { setOpen(false); requestAnimationFrame(() => toggleRef.current?.focus()); }; return <section className="roomCard roomCardMacintosh" aria-labelledby="macintosh-birth-room-title"><button ref={toggleRef} id="macintosh-birth-room-toggle" type="button" className="roomToggle" aria-expanded={open} aria-controls="macintosh-birth-room-panel" onClick={() => setOpen((value) => !value)}><span className="roomIndex">ROOM / 1984–1991</span><span className="roomTitle" id="macintosh-birth-room-title">Macintosh誕生展示室</span><span className="roomDescription">文字の世界から、直接操作するGUIへ</span><span className="roomMeta"><span>18 EXHIBITS</span><span>HISTORICAL UI RECONSTRUCTION</span></span><span className="roomArrow" aria-hidden="true">↓</span></button><div id="macintosh-birth-room-panel" className="roomPanel" data-open={open} role="region" aria-labelledby="macintosh-birth-room-toggle" aria-hidden={!open} inert={!open}><div className="roomPanelInner"><div className="macRoomBody"><header className="macRoomIntro"><p>PERIOD ROOM / 1984–1991</p><h3>1984年、画面上のものをマウスで動かす</h3><p>初代Macintoshでは、文字コマンドだけでなく、アイコン、ファイル、ウィンドウをマウスで直接扱えました。ここでは起動、Finder、ゴミ箱、MacPaintの選択と移動を順に体験します。実機そのものではない、史実を理解するための独自再構成です。</p><ol><li>POWER</li><li>HAPPY MAC</li><li>? DISK</li><li>FINDER</li><li>MACPAINT</li></ol></header><div className="macExhibitGrid">{macintoshBirthExhibits.map((exhibit, index) => <article className="macExhibit" key={exhibit.id} id={exhibit.id} aria-labelledby={`${exhibit.id}-title`}><header><span>{String(index + 1).padStart(2, "0")}</span><div><p>{exhibitContext[exhibit.demo] ?? exhibit.period} / 史実ベースの再構成</p><h4 id={`${exhibit.id}-title`}>{exhibit.title}</h4></div></header><p>{exhibit.summary}</p><ExhibitDemo type={exhibit.demo} active={open && visible} reduced={reduced} /><p className="macInteraction"><strong>キーボード／タッチ操作</strong>{exhibit.interaction}</p></article>)}</div><button type="button" className="roomClose macRoomClose" onClick={close}>展示室を閉じる</button></div></div></div></section>; }
