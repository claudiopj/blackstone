try { const v = localStorage.getItem('bootIntro'); if (v === 'off') document.documentElement.classList.add('no-splash'); if (v) document.documentElement.dataset.intro = v; } catch (e) {}
try { if (new URLSearchParams(location.search).has('boot')) { document.documentElement.classList.add('no-splash', 'boot-wait'); window.__splashDone = true; } } catch (e) {}
