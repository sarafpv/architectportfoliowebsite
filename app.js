
const $ = id => document.getElementById(id);

const asset = n =>
    'assets/page-' + String(n).padStart(2, '0') + '.webp';

const el = (tag, text, cls) => {
    let e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
};

function enlarge(src) {
    openHD(src);
}

// Selected works and project galleries

for (const [i, p] of portfolio.projects.entries()) {

    let b = el('button', null, 'project');

    let im = el('img');

    im.src = 'assets/' + p.image;
    im.alt = p.name + ' project artwork';
    im.loading = 'lazy';

    b.append(
        im,
        el('small', String(i + 1).padStart(2, '0') + ' / ' + p.type),
        el('h3', p.name + ' ↗'),
        el('small', p.location)
    );

    b.onclick = () => {

        let d = $('detailbody');

        d.replaceChildren(
            el('p', p.type, 'eyebrow'),
            el('h2', p.name),
            el('p', p.location + ' · ' + p.meta),
            el('p', p.description)
        );

        for (let n of p.pages) {

            let im = el('img', null, 'detail-image');

            im.src = asset(n);
            im.alt = p.name + ' portfolio page ' + n;
            im.loading = 'lazy';
            im.tabIndex = 0;

            im.onclick = () => enlarge(im.src);

            im.onkeydown = e => {
                if (e.key === 'Enter') {
                    enlarge(im.src);
                }
            };

            d.append(im);
        }

        $('detail').showModal();
    };

    $('projects').append(b);
}

// Dialog controls

for (let id of ['detail', 'viewer']) {

    $(id).querySelector('.close').onclick = () => {
        $(id).close();
    };

    $(id).addEventListener('click', e => {
        if (e.target === $(id)) {
            $(id).close();
        }
    });
}

// About section

$('person').textContent = portfolio.name;

for (let k of ['bio', 'education', 'skills', 'activities']) {
    $(k).textContent = portfolio[k];
}

// Contact section

$('email').textContent = 'Email me ↗';
$('email').href = 'mailto:' + portfolio.email;

// Automatic copyright year

$('year').textContent = new Date().getFullYear();




// High-resolution image viewer, independent of the flipbook renderer.
let hdIndex = null;
const totalPages = 24;
function resizeHD() {
    const img = $('large');
    const value = $('hdzoom').value;
    img.style.width = value === 'native' ? (img.naturalWidth || 1) + 'px' : value + '%';
}
function openHD(src, index = null) {
    hdIndex = index;
    $('hdzoom').value = '100';
    $('large').src = src;
    $('hdcounter').textContent = index === null ? 'Drawing detail' : `Page ${index + 1} / ${totalPages}`;
    $('hdprev').disabled = index === null || index === 0;
    $('hdnext').disabled = index === null || index === totalPages - 1;
    if (!$('viewer').open) $('viewer').showModal();
    resizeHD();
    $('hdscroll').scrollTo(0, 0);
}
$('hdzoom').onchange = resizeHD;
$('large').onload = resizeHD;
$('hdprev').onclick = () => { if (hdIndex > 0) openHD(asset(hdIndex), hdIndex - 1); };
$('hdnext').onclick = () => { if (hdIndex !== null && hdIndex < totalPages - 1) openHD(asset(hdIndex + 2), hdIndex + 1); };

async function initFlipbook() {
    const status = $('bookstatus'), container = $('flipbook'), reader = $('reader');
    const stage = $('bookstage'), size = $('booksize');
    const prev = $('prev'), next = $('next'), jump = $('jump');
    if (!window.St?.PageFlip) throw new Error('Flipbook library failed to load. Refresh or open the PDF.');
    const first = new Image();
    first.src = asset(1);
    await first.decode();
    const ratio = first.naturalHeight / first.naturalWidth;
    const book = new St.PageFlip(container, {
        width: 1000, height: Math.round(1000 * ratio), size: 'stretch',
        minWidth: 140, maxWidth: 6000, minHeight: Math.round(140 * ratio), maxHeight: Math.round(6000 * ratio),
        drawShadow: true, maxShadowOpacity: .45, flippingTime: 900,
        showCover: true, usePortrait: true, autoSize: false,
        mobileScrollSupport: false, useMouseEvents: true, showPageCorners: true
    });
    window.portfolioFlipbook = book;
    const pages = Array.from({length: totalPages}, (_, i) => {
        const page = el('div', null, 'portfolio-page');
        const img = new Image();
        img.src = asset(i + 1); img.alt = `Portfolio page ${i + 1}`;
        img.draggable = false; img.decoding = 'async';
        img.onerror = () => { page.dataset.error = `Page ${i + 1} could not load`; };
        page.append(img); container.append(page); return page;
    });
    function sync() {
        const i = book.getCurrentPageIndex(), count = book.getPageCount();
        $('counter').textContent = `${i + 1} / ${count}`;
        jump.value = i + 1; jump.max = count;
        prev.disabled = i === 0; next.disabled = i >= count - 1;
    }
    function layout() {
        const factor = Number($('zoom').value) / 100;
        const base = stage.clientWidth;
        const single = base < 600;
        const width = Math.max(280, Math.floor(base * factor));
        size.style.width = width + 'px';
        size.style.height = Math.ceil(width * ratio / (single ? 1 : 2)) + 'px';
        container.style.width = '100%'; container.style.height = '100%';
        stage.classList.toggle('zoomed', factor > 1);
    }
    layout();
    book.on('init', () => { status.hidden = true; sync(); });
    book.on('flip', sync);
    book.on('changeOrientation', sync);
    book.on('changeState', e => { if (e.data === 'read') sync(); });
    book.loadFromHTML(pages);
    prev.onclick = () => book.flipPrev('bottom');
    next.onclick = () => book.flipNext('bottom');
    function go() { book.turnToPage(Math.max(0, Math.min(totalPages - 1, Math.floor(Number(jump.value) || 1) - 1))); sync(); }
    jump.onchange = go;
    jump.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    function relayout() { layout(); requestAnimationFrame(() => { book.update(); sync(); }); }
    $('zoom').onchange = relayout;
    window.addEventListener('resize', relayout);
    $('hdpage').onclick = async () => {
        if (document.fullscreenElement) await document.exitFullscreen();
        const i = book.getCurrentPageIndex(); openHD(asset(i + 1), i);
    };
    container.addEventListener('dblclick', async e => {
        const page = e.target.closest('.portfolio-page');
        const i = page ? pages.indexOf(page) : -1;
        const index = i < 0 ? book.getCurrentPageIndex() : i;
        if (document.fullscreenElement) await document.exitFullscreen();
        openHD(asset(index + 1), index);
    });
    $('full').onclick = async () => {
        try { if (document.fullscreenElement) await document.exitFullscreen(); else await reader.requestFullscreen(); }
        catch (e) { console.error(e); }
    };
    document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; relayout(); });
    reader.tabIndex = 0;
    reader.onkeydown = e => { if (['INPUT','SELECT','BUTTON'].includes(e.target.tagName)) return; if (e.key === 'ArrowRight') { e.preventDefault(); book.flipNext(); } if (e.key === 'ArrowLeft') { e.preventDefault(); book.flipPrev(); } };
    sync();
}
initFlipbook().catch(error => { console.error(error); $('bookstatus').hidden = false; $('bookstatus').textContent = error.message; });
