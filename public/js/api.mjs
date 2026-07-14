'use strict';

export async function buildFont(payload) {
  const res = await fetch('/api/build', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Build failed');
  return data;
}

export async function downloadPackage(payload) {
  const res = await fetch('/api/package', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Package generation failed');
  }

  return {
    blob: await res.blob(),
    fileName: res.headers.get('Content-Disposition')?.match(/filename="(.+?)"/)?.[1] || 'package.zip',
  };
}

export function startFixPolling(btn) {
  const timer = setInterval(async () => {
    try {
      const p = await (await fetch('/api/fix/progress')).json();
      if (p.active) btn.textContent = `Fixing SVG ${p.done}/${p.total}...`;
    } catch {}
  }, 400);
  return () => clearInterval(timer);
}
