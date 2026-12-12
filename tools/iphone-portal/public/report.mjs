import { summary } from './state.mjs';

// Treat a missing version as the historical, unversioned contract.
export function report(runs, manifest, owner, sessionId, userAgent) {
  const s = summary(runs);
  const counts = `${s.done}／${s.total}回記録 · PASS ${s.PASS} · FAIL ${s.FAIL} · 未実施 ${s.NOT_TESTED} · 判定不能 ${s.UNKNOWN}`;
  const lines = [
    'iPhone実機試験', 'セッション ' + sessionId,
    '端末（申告） ' + (owner.device || '未申告'), 'iOS（申告） ' + (owner.ios || '未申告'),
    'ブラウザの報告値 ' + userAgent, counts
  ];
  for (const target of manifest.targets) {
    const repository = target.repository ?? 'tetsujisugimori-coder/Loading-museum';
    lines.push('', `${repository} #${target.pr} ${target.title}`, `HEAD ${target.head}`, `tree ${target.tree}`,
      `manifest SHA-256 ${target.manifestHash}`, `試験契約 ${target.contractVersion ?? '未指定（旧契約）'}`);
    for (const row of runs.filter(item => item.repository === repository && item.pr === target.pr &&
      item.head === target.head && item.tree === target.tree && item.manifestHash === target.manifestHash &&
      (item.contractVersion ?? null) === (target.contractVersion ?? null))) {
      lines.push(`${row.item} ${row.repetition}回目 ${row.result} ${row.at ?? '日時なし'}${row.note ? ' — ' + row.note.replace(/\r?\n/g, ' / ') : ''}`);
    }
  }
  return lines.join('\n');
}
