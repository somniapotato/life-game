"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawGlobe = drawGlobe;
exports.drawScene = drawScene;
exports.drawLifeGrid = drawLifeGrid;
exports.drawPoster = drawPoster;
const C = {
    paper: '#f4efe6',
    paper2: '#fbf7ef',
    paper3: '#efe7d9',
    ink: '#1f2a26',
    inkSoft: '#4e5a54',
    muted: '#8a8175',
    line: '#ded3c0',
    accent: '#b4552f',
    accentSoft: '#e8c7b4',
    green: '#3f6b5e',
    greenSoft: '#c8d8cf',
    gold: '#a98238',
    danger: '#a33b2f',
};
function hashString(value) {
    let h = 0x811c9dc5;
    for (let i = 0; i < value.length; i++) {
        h ^= value.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
}
function drawGlobe(ctx, w, h, dots, tick) {
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#f8f2e7');
    bg.addColorStop(1, '#e9dfd0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const padX = w * 0.06;
    const padY = h * 0.12;
    const innerW = w - padX * 2;
    const innerH = h - padY * 2;
    ctx.strokeStyle = 'rgba(31,42,38,0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
        const y = padY + (innerH / 6) * i;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(padX + innerW, y);
        ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
        const x = padX + (innerW / 8) * i;
        ctx.beginPath();
        ctx.moveTo(x, padY);
        ctx.lineTo(x, padY + innerH);
        ctx.stroke();
    }
    for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        const x = padX + ((dot.lon + 180) / 360) * innerW;
        const y = padY + ((90 - dot.lat) / 180) * innerH;
        const weight = (hashString(`${dot.lat}:${dot.lon}`) % 100) / 100;
        const pulse = 0.5 + 0.5 * Math.sin(tick * 0.9 + i * 0.7);
        const radius = 1.2 + weight * 1.8 + (i % 11 === 0 ? pulse * 1.8 : 0);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle =
            i % 17 === 0
                ? `rgba(180,85,47,${0.55 + pulse * 0.3})`
                : `rgba(31,42,38,${0.28 + weight * 0.35})`;
        ctx.fill();
    }
    ctx.strokeStyle = 'rgba(31,42,38,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, padY, innerW, innerH);
}
const SKIN = ['#f0c9a8', '#d8a579', '#b07a52', '#8a5a3b'];
const HAIR = ['#2b2320', '#4a3328', '#6b4a2f', '#b9a58a'];
const CLOTH = ['#3f6b5e', '#b4552f', '#425365', '#7a5a72', '#a98238'];
function drawPerson(ctx, x, y, scale, skin, hair, cloth, older) {
    const u = scale;
    const hairColor = older ? '#c9c3b6' : hair;
    // legs
    ctx.fillStyle = '#425365';
    ctx.fillRect(x + 5 * u, y - 10 * u, 3 * u, 9 * u);
    ctx.fillRect(x + 10 * u, y - 10 * u, 3 * u, 9 * u);
    // body
    ctx.fillStyle = cloth;
    ctx.fillRect(x + 4 * u, y - 19 * u, 10 * u, 10 * u);
    // arms
    ctx.fillStyle = skin;
    ctx.fillRect(x + 2 * u, y - 18 * u, 2 * u, 7 * u);
    ctx.fillRect(x + 14 * u, y - 18 * u, 2 * u, 7 * u);
    // head
    ctx.fillStyle = skin;
    ctx.fillRect(x + 5 * u, y - 26 * u, 8 * u, 8 * u);
    // hair
    ctx.fillStyle = hairColor;
    ctx.fillRect(x + 4 * u, y - 27 * u, 10 * u, 3 * u);
    if (older)
        ctx.fillRect(x + 4 * u, y - 24 * u, 2 * u, 1 * u);
    // eyes
    ctx.fillStyle = '#20302e';
    ctx.fillRect(x + 6.5 * u, y - 23 * u, 1.2 * u, 1.2 * u);
    ctx.fillRect(x + 10.3 * u, y - 23 * u, 1.2 * u, 1.2 * u);
    // mouth
    ctx.fillStyle = '#85523f';
    ctx.fillRect(x + 8 * u, y - 20.5 * u, 2 * u, 0.8 * u);
}
function drawScene(ctx, w, h, opts) {
    ctx.clearRect(0, 0, w, h);
    const night = opts.weather === 'night';
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (night) {
        sky.addColorStop(0, '#25394c');
        sky.addColorStop(1, '#4c6472');
    }
    else if (opts.weather === 'rain') {
        sky.addColorStop(0, '#a9bcc0');
        sky.addColorStop(1, '#d6dedb');
    }
    else if (opts.weather === 'snow') {
        sky.addColorStop(0, '#c9d8dc');
        sky.addColorStop(1, '#eef2ef');
    }
    else {
        sky.addColorStop(0, '#bcd3d4');
        sky.addColorStop(1, '#f2e7d5');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // sun / moon
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.18, w * 0.055, 0, Math.PI * 2);
    ctx.fillStyle = night ? '#e8e3d2' : '#f0c58a';
    ctx.fill();
    if (night) {
        ctx.beginPath();
        ctx.arc(w * 0.84, h * 0.16, w * 0.048, 0, Math.PI * 2);
        ctx.fillStyle = sky;
        ctx.fill();
    }
    // clouds
    ctx.fillStyle = night ? 'rgba(220,230,230,0.12)' : 'rgba(255,250,240,0.55)';
    for (let i = 0; i < 3; i++) {
        const cx = w * (0.15 + i * 0.28);
        const cy = h * (0.16 + (i % 2) * 0.07);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.4);
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.09, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    // ground
    const groundY = h * 0.72;
    ctx.fillStyle = night ? '#2f4a43' : '#8aa88a';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = night ? '#3d5c52' : '#a9c29f';
    ctx.fillRect(0, groundY, w, h * 0.03);
    if (opts.urban) {
        for (let i = 0; i < 4; i++) {
            const bw = w * (0.1 + (i % 3) * 0.03);
            const bh = h * (0.18 + (i % 4) * 0.06);
            const bx = w * (0.06 + i * 0.14);
            ctx.fillStyle = night ? '#34495a' : '#d9cfbe';
            ctx.fillRect(bx, groundY - bh, bw, bh);
            ctx.fillStyle = night ? '#f0c58a' : 'rgba(31,42,38,0.18)';
            for (let row = 0; row < 4; row++) {
                for (let col = 0; col < 2; col++) {
                    if ((row + col + i) % 3 === 0)
                        continue;
                    ctx.fillRect(bx + bw * (0.2 + col * 0.4), groundY - bh + 8 + row * (bh / 5), bw * 0.14, bw * 0.1);
                }
            }
        }
    }
    else {
        const hx = w * 0.08;
        const hw = w * 0.24;
        const hh = h * 0.24;
        ctx.fillStyle = night ? '#4a4e55' : '#e3d3b8';
        ctx.fillRect(hx, groundY - hh, hw, hh);
        ctx.fillStyle = night ? '#5b3d35' : '#b4552f';
        ctx.beginPath();
        ctx.moveTo(hx - w * 0.02, groundY - hh);
        ctx.lineTo(hx + hw / 2, groundY - hh - h * 0.12);
        ctx.lineTo(hx + hw + w * 0.02, groundY - hh);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = night ? '#f0c58a' : '#f7e9c8';
        ctx.fillRect(hx + hw * 0.2, groundY - hh * 0.7, hw * 0.22, hh * 0.25);
        ctx.fillRect(hx + hw * 0.58, groundY - hh * 0.7, hw * 0.22, hh * 0.25);
        // trees
        for (let i = 0; i < 2; i++) {
            const tx = w * (0.55 + i * 0.18);
            ctx.fillStyle = night ? '#3a5a4f' : '#3f6b5e';
            ctx.beginPath();
            ctx.arc(tx, groundY - h * 0.1, w * 0.045, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = night ? '#3a2e28' : '#7a5a3a';
            ctx.fillRect(tx - w * 0.008, groundY - h * 0.08, w * 0.016, h * 0.08);
        }
    }
    // people
    const baseY = groundY + h * 0.14;
    const seed = hashString(`${opts.age}:${opts.quintile}`);
    const playerScale = Math.max(1.5, Math.min(2.6, w / 120));
    drawPerson(ctx, w * 0.45, baseY, playerScale, SKIN[opts.quintile % SKIN.length], HAIR[seed % HAIR.length], CLOTH[opts.quintile % CLOTH.length], opts.age > 64);
    const members = opts.family.slice(0, 4);
    members.forEach((member, index) => {
        const side = index % 2 === 0 ? -1 : 1;
        const offset = 0.12 + Math.floor(index / 2) * 0.1;
        const x = w * 0.45 + side * w * offset;
        const small = member.role === 'child' || member.role === 'pet' ? 0.68 : 0.85;
        if (member.role === 'pet') {
            ctx.fillStyle = '#a98238';
            ctx.fillRect(x, baseY - 3 * playerScale, 6 * playerScale * small, 3 * playerScale * small);
            ctx.fillRect(x + 4 * playerScale * small, baseY - 5 * playerScale, 3 * playerScale * small, 2 * playerScale * small);
            return;
        }
        drawPerson(ctx, x, baseY, playerScale * small, SKIN[(opts.quintile + index + 1) % SKIN.length], HAIR[(seed + index + 1) % HAIR.length], CLOTH[(opts.quintile + index + 2) % CLOTH.length], false);
    });
    // weather overlay
    if (opts.weather === 'rain') {
        ctx.strokeStyle = 'rgba(70,96,110,0.35)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 46; i++) {
            const x = (i * 37) % w;
            const y = (i * 71) % h;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 3, y + 10);
            ctx.stroke();
        }
    }
    else if (opts.weather === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let i = 0; i < 36; i++) {
            const x = (i * 53) % w;
            const y = (i * 31) % h;
            ctx.beginPath();
            ctx.arc(x, y, 1.2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
function drawLifeGrid(ctx, w, h, deathAge, milestones) {
    const rows = 90;
    const cols = 52;
    const cw = w / cols;
    const ch = h / rows;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = C.paper3;
    ctx.fillRect(0, 0, w, h);
    const markRows = new Set();
    for (const item of milestones) {
        if (item.kind === 'milestone' || item.kind === 'bad')
            markRows.add(Math.floor(item.age));
    }
    for (let year = 0; year < rows; year++) {
        const lived = Math.max(0, Math.min(1, deathAge - year));
        for (let week = 0; week < cols; week++) {
            const isLived = week / cols < lived;
            let color = 'rgba(31,42,38,0.06)';
            if (isLived) {
                color = 'rgba(31,42,38,0.74)';
                if (year >= deathAge - 1)
                    color = 'rgba(180,85,47,0.9)';
                if (markRows.has(year) && week < 3)
                    color = C.gold;
            }
            ctx.fillStyle = color;
            ctx.fillRect(week * cw, year * ch, Math.max(0.6, cw - 0.5), Math.max(0.6, ch - 0.5));
        }
        if ((year + 1) % 10 === 0) {
            ctx.fillStyle = 'rgba(251,247,239,0.55)';
            ctx.fillRect(0, year * ch, w, Math.max(0.5, ch * 0.18));
        }
    }
}
function drawPoster(ctx, w, h, input) {
    var _a, _b;
    const { summary } = input;
    const pad = 56;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w * 0.2, 0, 10, w * 0.2, 0, w * 0.9);
    glow.addColorStop(0, 'rgba(232,199,180,0.55)');
    glow.addColorStop(1, 'rgba(244,239,230,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h * 0.55);
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.fillStyle = C.muted;
    ctx.font = '500 22px sans-serif';
    ctx.fillText('另一种人生 · 人生模拟', pad, 88);
    ctx.fillStyle = C.ink;
    ctx.font = '600 30px sans-serif';
    ctx.fillText(`${summary.birthYear} 年 · ${summary.seed.toUpperCase()}`, pad, 128);
    ctx.font = 'bold 78px serif';
    ctx.fillText(fit(ctx, summary.country.nameZh, w - pad * 2), pad, 236);
    ctx.font = '400 32px sans-serif';
    ctx.fillStyle = C.inkSoft;
    ctx.fillText(fit(ctx, `${summary.name} · ${summary.sex === 'male' ? '男' : '女'} · ${summary.urban ? '城市' : '乡村'}`, w - pad * 2), pad, 286);
    // lifespan
    ctx.fillStyle = C.ink;
    ctx.font = 'bold 150px serif';
    ctx.fillText(String(Math.round(summary.lifespan)), pad, 452);
    ctx.font = '400 40px serif';
    ctx.fillText('岁', pad + ctx.measureText(String(Math.round(summary.lifespan))).width + 8, 452);
    ctx.font = '400 26px sans-serif';
    ctx.fillStyle = summary.difference >= 0 ? C.green : C.accent;
    const diffText = summary.difference >= 0
        ? `比这个国家的平均寿命多 ${summary.difference.toFixed(1)} 年`
        : `比这个国家的平均寿命少 ${Math.abs(summary.difference).toFixed(1)} 年`;
    ctx.fillText(diffText, pad, 492);
    ctx.fillStyle = C.inkSoft;
    ctx.font = '400 24px sans-serif';
    ctx.fillText(`离开的方式：${(_b = CAUSE_TEXT[(_a = summary.deathCause) !== null && _a !== void 0 ? _a : '']) !== null && _b !== void 0 ? _b : '—'}`, pad, 522);
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, 550);
    ctx.lineTo(w - pad, 550);
    ctx.stroke();
    // facts
    const facts = [
        ['抽中概率', `${(summary.probability * 100).toFixed(2)}%`],
        ['学历', EDUCATION_TEXT[summary.education]],
        ['职业', CAREER_TEXT[summary.career]],
        ['子女', `${summary.children} 个`],
    ];
    facts.forEach(([label, value], index) => {
        const x = pad + (index % 2) * (w * 0.43);
        const y = 596 + Math.floor(index / 2) * 74;
        ctx.fillStyle = C.muted;
        ctx.font = '400 22px sans-serif';
        ctx.fillText(label, x, y);
        ctx.fillStyle = C.ink;
        ctx.font = '600 30px sans-serif';
        ctx.fillText(value, x, y + 34);
    });
    // milestones
    ctx.fillStyle = C.muted;
    ctx.font = '500 22px sans-serif';
    ctx.fillText('几个时刻', pad, 760);
    const keyMoments = summary.timeline.filter((item) => item.key !== 'endRecord' &&
        (item.kind === 'milestone' || item.kind === 'bad' || item.kind === 'event'));
    const moments = keyMoments.length <= 6
        ? keyMoments
        : Array.from({ length: 6 }, (_, i) => keyMoments[Math.round((i * (keyMoments.length - 1)) / 5)]);
    moments.forEach((item, index) => {
        const y = 802 + index * 54;
        ctx.fillStyle = C.accent;
        ctx.font = '600 24px sans-serif';
        ctx.fillText(`${Math.floor(item.age)} 岁`, pad, y);
        ctx.fillStyle = C.inkSoft;
        ctx.font = '400 23px sans-serif';
        const text = item.text.replace(/\s+/g, ' ');
        ctx.fillText(fit(ctx, text, w - pad * 2 - 110), pad + 92, y);
    });
    // mini grid
    const gridW = w - pad * 2;
    const gridX = pad;
    const gridY = 1104;
    drawMiniGrid(ctx, gridX, gridY, gridW, 130, summary.lifespan);
    ctx.fillStyle = C.muted;
    ctx.font = '400 20px sans-serif';
    ctx.fillText(fit(ctx, `seed ${summary.seed} · 数据 UN WPP 2024 / World Bank WDI · ${input.dataVersion}`, w - pad * 2), pad, h - 86);
    ctx.fillText('一段虚构的人生，不是对真实命运的预测。', pad, h - 58);
}
function drawMiniGrid(ctx, x, y, w, h, deathAge) {
    const rows = 45;
    const cols = 26;
    const cw = w / cols;
    const ch = h / rows;
    for (let year = 0; year < rows; year++) {
        const age = (year / rows) * 90;
        const lived = Math.max(0, Math.min(1, (deathAge - age) / (90 / rows)));
        for (let week = 0; week < cols; week++) {
            const isLived = week / cols < lived;
            ctx.fillStyle = isLived ? 'rgba(31,42,38,0.72)' : 'rgba(31,42,38,0.07)';
            ctx.fillRect(x + week * cw, y + year * ch, Math.max(0.5, cw - 0.4), Math.max(0.5, ch - 0.4));
        }
    }
}
function fit(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth)
        return text;
    let value = text;
    while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
        value = value.slice(0, -1);
    }
    return `${value}…`;
}
const EDUCATION_TEXT = {
    noSchool: '没有正式上学',
    primary: '小学',
    secondary: '中学',
    tertiary: '大学',
};
const CAUSE_TEXT = {
    childhood: '幼年',
    illness: '疾病',
    later: '年老',
};
const CAREER_TEXT = {
    noJob: '没有工作',
    agriculture: '农业',
    industry: '工业与手艺',
    services: '服务业',
    outside: '灵活就业',
};
