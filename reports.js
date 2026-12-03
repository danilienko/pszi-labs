// Есептер беті: .docx файлын браузерде көрсету (docx-preview), жүктеп алу сілтемесі, #labN арқылы бірден ашу.
(() => {
  const viewer = document.getElementById('viewer');
  const doc = document.getElementById('viewer-doc');
  const status = document.getElementById('viewer-status');
  const title = document.getElementById('viewer-title');
  const dl = document.getElementById('viewer-dl');

  // Беттің ені 21 см (~794 px); тар экранда сыятындай кішірейтеміз
  function fit() {
    const page = doc.querySelector('section.docx');
    if (!page) return;
    const k = Math.min(1, (doc.clientWidth - 24) / page.offsetWidth);
    doc.querySelector('.docx-wrapper').style.zoom = k < 1 ? k.toFixed(3) : '';
  }

  async function open(n) {
    const card = document.getElementById('lab' + n);
    title.textContent = `№${n} · ${card.querySelector('h2').textContent}`;
    dl.href = `reports/esep-${n}.docx`;
    dl.setAttribute('download', `Есеп №${n} Мансур Д.К. СИБ-23-3.docx`);
    viewer.hidden = false;
    doc.innerHTML = '';
    status.textContent = 'Жүктелуде…';
    viewer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    try {
      const res = await fetch(`reports/esep-${n}.docx`);
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      await window.docx.renderAsync(blob, doc, null, { inWrapper: true, useBase64URL: true, breakPages: true, ignoreLastRenderedPageBreak: true });
      status.textContent = '';
      fit();
      history.replaceState(null, '', '#lab' + n);
    } catch (e) {
      status.textContent = 'Есепті браузерде ашу мүмкін болмады. «Жүктеп алу» батырмасы арқылы Word-та ашыңыз.';
    }
  }

  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => open(b.dataset.open)));
  document.getElementById('viewer-close').addEventListener('click', () => {
    viewer.hidden = true; doc.innerHTML = '';
    history.replaceState(null, '', location.pathname);
  });
  addEventListener('resize', fit);
  const fromHash = () => { const m = /^#lab([1-6])$/.exec(location.hash); if (m) open(m[1]); };
  addEventListener('hashchange', fromHash);
  fromHash();
})();
