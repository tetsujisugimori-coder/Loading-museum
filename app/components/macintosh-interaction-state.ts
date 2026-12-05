export type Bounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export function rectanglesOverlap(first: Bounds, second: Bounds) {
  return (
    first.right >= second.left &&
    first.left <= second.right &&
    first.bottom >= second.top &&
    first.top <= second.bottom
  );
}

export const SYSTEM_1_TO_6_CHOICES = [
  { label: "System 1", year: "1984", note: "Finderと単一アプリの直接操作", preview: "単一アプリ" },
  { label: "System 2", year: "1985", note: "Finder操作の整備", preview: "Finder整備" },
  { label: "System 3", year: "1986", note: "階層ファイルの改善", preview: "階層改善" },
  { label: "System 4", year: "1987", note: "大きな記憶装置への対応", preview: "大容量対応" },
  { label: "System 5", year: "1987", note: "1987年のMultiFinder導入。画面は展示用の簡略化です。", preview: "MultiFinder" },
  { label: "System 6", year: "1988", note: "安定した日常環境。System 5/6の詳細差は展示上簡略化しています。", preview: "安定した環境" },
] as const;

export type SystemActivation = "click" | "enter" | "space";

export function selectSystemChoice(currentIndex: number, requestedIndex: number, activation: SystemActivation) {
  if (!["click", "enter", "space"].includes(activation)) return currentIndex;
  if (!Number.isInteger(requestedIndex) || requestedIndex < 0 || requestedIndex >= SYSTEM_1_TO_6_CHOICES.length) return currentIndex;
  return requestedIndex;
}

export const MAC_WINDOW_DESKTOP = { width: 332, height: 215 } as const;

const initialWindows = {
  "Read Me": { x: 20, y: 42, width: 215, height: 132 },
  Calculator: { x: 86, y: 72, width: 190, height: 108 },
} as const;

export type MacWindowName = keyof typeof initialWindows;
export type MacWindowRect = { x: number; y: number; width: number; height: number };
export type MacWindowMode = "move" | "grow";

type WindowAction =
  | { type: "front" | "toggle" | "cancel"; name: MacWindowName }
  | { type: "geometry"; name: MacWindowName; mode: MacWindowMode; dx: number; dy: number }
  | { type: "reset" };

export function createMacWindows() {
  return {
    rectangles: { ...initialWindows } as Record<MacWindowName, MacWindowRect>,
    order: ["Calculator", "Read Me"] as MacWindowName[],
    explanation: "タイトルバーで位置を変え、右下のGrow boxで大きさを変えます。手前の窓が奥の窓を覆います。",
  };
}

export function adjustMacWindow(rect: MacWindowRect, mode: MacWindowMode, dx: number, dy: number): MacWindowRect {
  const { width, height } = MAC_WINDOW_DESKTOP;
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(value)));
  if (mode === "move") {
    return { ...rect, x: clamp(rect.x + dx, 0, width - rect.width), y: clamp(rect.y + dy, 18, height - rect.height) };
  }
  return { ...rect, width: clamp(rect.width + dx, 130, width - rect.x), height: clamp(rect.height + dy, 82, height - rect.y) };
}

export function updateMacWindows(state: ReturnType<typeof createMacWindows>, action: WindowAction) {
  if (action.type === "reset") return { ...createMacWindows(), explanation: "二つの窓の開閉、重なり順、位置と大きさを初期状態に戻しました。" };

  const { name } = action;
  const open = state.order.includes(name);
  const front = state.order.at(-1);
  const remaining = state.order.filter((window) => window !== name);
  if (action.type === "toggle") {
    if (!open) return { ...state, order: [...remaining, name], explanation: `${name}を開き、前面に表示しました。` };
    const nextFront = remaining.at(-1);
    const next = !nextFront ? "画面に窓がなくなりました。" : front === name ? `${nextFront}が前面になりました。` : `前面の${nextFront}はそのままです。`;
    return { ...state, order: remaining, explanation: `${name}を閉じました。${next}` };
  }
  if (!open) return state;
  if (action.type === "cancel") return { ...state, explanation: `${name}の操作を取り消しました。窓の状態は確定済みのままです。` };
  const order = [...remaining, name];
  const broughtForward = front !== name;
  const layering = broughtForward ? `${name}が前面に移り、${front}は背面になりました。` : "";
  if (action.type !== "geometry") return broughtForward ? { ...state, order, explanation: layering } : state;

  const rect = state.rectangles[name];
  const next = adjustMacWindow(rect, action.mode, action.dx, action.dy);
  const moved = next.x !== rect.x || next.y !== rect.y;
  const resized = next.width !== rect.width || next.height !== rect.height;
  const explanation = moved ? `${name}を移動しました。窓の大きさはそのままです。`
    : resized ? `${name}の大きさを変えました。左上の位置はそのままです。`
    : layering ? "" : `${name}の位置と大きさは変わりませんでした。`;
  return { order, rectangles: { ...state.rectangles, [name]: next }, explanation: layering + explanation };
}
