// Sniper Population Zero - main.js (Vite)

// Canvas e contexto
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Elementos UI
const mainMenu = document.getElementById('main-menu');
const gameContainer = document.getElementById('game-container');
const scoreEl = document.getElementById('score');
const zoomEl = document.getElementById('zoom-val');
const ammoBar = document.getElementById('ammo-bar');
const reloadWarn = document.getElementById('reload-warning');
const msgArea = document.getElementById('message-area');
const fileInput = document.getElementById('file-input');
const toastyGuy = document.getElementById('toasty-guy');
const popBar = document.getElementById('population-bar');
const jsonInputGame = document.getElementById('json-input-game');

// Configuração Mundo
let width, height;
let worldWidth = 3000;
const worldHeight = 2500;

const WALK_MIN_Y = 1300;
const WALK_MAX_Y = 1700;

// Câmera e Mira
let cameraX = 0;
let cameraY = WALK_MAX_Y - 300; // não usado no desenho 2D principal, mas mantido
let zoom = 2.0;
let globalScale = 0.5;

// Estado do Jogo
let targets = [];
let particles = [];
let pdfNames = [];
let score = 0;
let ammo = 5;
let isReloading = false;
let isScopeActive = false;
let isPaused = false;
let panicMode = false;
let panicTimer = 0;

let mouseX = 0;
let mouseY = 0;
let recoil = 0;

// Cores
const HAIR_COLORS = ['#212121', '#5D4037', '#FFC107', '#E65100', '#880E4F', '#1A237E'];
const HOODIE_COLORS = ['#ECEFF1', '#37474F', '#263238', '#BF360C'];
const SKIRT_COLORS = ['#3E2723', '#1A237E', '#880E4F', '#212121'];

// ---------- CLASSES ----------

class Target {
    constructor(name, isFemale, savedData = null) {
        if (savedData) {
            this.name = savedData.name;
            this.isFemale = savedData.isFemale;
            this.x = savedData.x;
            this.y = savedData.y;
            this.colors = savedData.colors;
            this.active = savedData.active;
        } else {
            this.name = name;
            this.isFemale = isFemale;
            this.x = Math.random() * (worldWidth - 200) + 100;
            this.y = Math.random() * (WALK_MAX_Y - WALK_MIN_Y) + WALK_MIN_Y;
            this.active = true;
            this.colors = {
                hair: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
                main: isFemale ? '#FFF' : HOODIE_COLORS[Math.floor(Math.random() * HOODIE_COLORS.length)],
                sec: isFemale ? SKIRT_COLORS[Math.floor(Math.random() * SKIRT_COLORS.length)] : '#111'
            };
        }

        this.destX = this.x;
        this.destY = this.y;
        this.pickNewDestination();

        this.baseSpeed = Math.random() * 2.0 + 2.0;
        this.animTimer = Math.random() * 10;
        this.width = 40;
        this.height = 100;
        this.facing = 'front';
    }

    pickNewDestination() {
        const margin = 100;
        this.destX = Math.random() * (worldWidth - margin * 2) + margin;
        this.destY = Math.random() * (WALK_MAX_Y - WALK_MIN_Y) + WALK_MIN_Y;
    }

    update(dt) {
        if (!this.active) return;

        let currentSpeed = this.baseSpeed;
        if (panicMode) {
            currentSpeed *= 4.0;
            if (Math.random() < 0.1) this.pickNewDestination();
        }

        const dx = this.destX - this.x;
        const dy = this.destY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (Math.abs(dx) > Math.abs(dy))
            this.facing = dx > 0 ? 'right' : 'left';
        else
            this.facing = dy > 0 ? 'front' : 'back';

        if (dist < 20) {
            this.pickNewDestination();
        } else {
            this.x += (dx / dist) * currentSpeed;
            this.y += (dy / dist) * currentSpeed;
        }

        this.animTimer += dt * currentSpeed * 4;
    }

    draw(ctx) {
        if (!this.active) return;

        const scale = (this.y - WALK_MIN_Y + 600) / 1000;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(scale, scale);

        // sombra
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        const walkCycle = Math.sin(this.animTimer);
        const walkCycle2 = Math.cos(this.animTimer);
        const bob = Math.abs(Math.sin(this.animTimer * 2)) * 3;
        ctx.translate(0, -bob);

        const flip = this.facing === 'left';
        if (flip) ctx.scale(-1, 1);

        if (this.isFemale) this.drawGirl(ctx, walkCycle, walkCycle2);
        else this.drawBoy(ctx, walkCycle, walkCycle2);

        if (flip) ctx.scale(-1, 1);

        // Nome (pdf completo)
        ctx.font = 'bold 16px Arial';
        const txtW = ctx.measureText(this.name).width;
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(-txtW / 2 - 5, -135, txtW + 10, 24);
        ctx.fillStyle = '#FFF';
        ctx.textAlign = 'center';
        ctx.fillText(this.name, 0, -118);

        ctx.restore();
    }

    drawBoy(ctx, c1, c2) {
        const isSide = this.facing === 'left' || this.facing === 'right';
        const isBack = this.facing === 'back';

        // Pernas
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#212121';
        ctx.lineCap = 'round';

        let lX = isSide ? Math.sin(this.animTimer) * 20 : -8;
        let rX = isSide ? -Math.sin(this.animTimer) * 20 : 8;
        let lY = isSide ? 0 : Math.sin(this.animTimer) * 5;
        let rY = isSide ? 0 : Math.sin(this.animTimer + Math.PI) * 5;

        ctx.beginPath();
        ctx.moveTo(isSide ? 0 : -8, -40);
        ctx.lineTo(lX, lY);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(isSide ? 0 : 8, -40);
        ctx.lineTo(rX, rY);
        ctx.stroke();

        // Tênis
        ctx.fillStyle = '#fff';
        ctx.fillRect(lX - 6, lY - 2, 12, 8);
        ctx.fillRect(rX - 6, rY - 2, 12, 8);
        ctx.fillStyle = '#F44336';
        ctx.fillRect(lX - 6, lY + 2, 12, 4);
        ctx.fillRect(rX - 6, rY + 2, 12, 4);

        // Jaqueta
        ctx.fillStyle = this.colors.main;
        if (isSide) {
            ctx.fillRect(-15, -95, 30, 60);
        } else {
            ctx.beginPath();
            ctx.moveTo(-25, -95);
            ctx.lineTo(25, -95);
            ctx.lineTo(28, -35);
            ctx.lineTo(-28, -35);
            ctx.fill();
        }

        // Zíper / detalhes
        if (!isBack && !isSide) {
            ctx.fillStyle = '#333';
            ctx.fillRect(-2, -95, 4, 60);
            ctx.fillStyle = '#fff';
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-5, -90);
            ctx.lineTo(-5, -70);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(5, -90);
            ctx.lineTo(5, -70);
            ctx.stroke();
        }

        // Braços
        ctx.lineWidth = 10;
        ctx.strokeStyle = this.colors.main;
        const swing = Math.cos(this.animTimer) * 20;
        if (isSide) {
            ctx.beginPath();
            ctx.moveTo(0, -90);
            ctx.lineTo(swing, -50);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(-25, -90);
            ctx.lineTo(-30, -50 + swing * 0.5);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(25, -90);
            ctx.lineTo(30, -50 - swing * 0.5);
            ctx.stroke();
        }

        // Cabeça
        ctx.fillStyle = '#FFCCBC';
        ctx.beginPath();
        ctx.arc(0, -100, 16, 0, Math.PI * 2);
        ctx.fill();

        // Rosto frontal
        if (!isBack && !isSide) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-6, -102, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(6, -102, 4, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-6, -102, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(6, -102, 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#D84315';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, -96, 3, 0, Math.PI);
            ctx.stroke();
        }

        // Cabelo
        ctx.fillStyle = this.colors.hair;
        ctx.beginPath();
        if (isBack) {
            ctx.arc(0, -100, 18, 0, Math.PI * 2);
        } else {
            ctx.arc(0, -105, 18, Math.PI, 0);
            ctx.lineTo(20, -100);
            ctx.lineTo(18, -90);
            ctx.lineTo(0, -95);
            ctx.lineTo(-18, -90);
            ctx.lineTo(-20, -100);
        }
        ctx.fill();
    }

    drawGirl(ctx, c1, c2) {
        const isSide = this.facing === 'left' || this.facing === 'right';
        const isBack = this.facing === 'back';

        // Pernas
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#FFCCBC';
        ctx.lineCap = 'round';

        let lX = isSide ? Math.sin(this.animTimer) * 18 : -6;
        let rX = isSide ? -Math.sin(this.animTimer) * 18 : 6;
        let lY = isSide ? 0 : Math.sin(this.animTimer) * 4;
        let rY = isSide ? 0 : Math.sin(this.animTimer + Math.PI) * 4;

        ctx.beginPath();
        ctx.moveTo(isSide ? 0 : -6, -40);
        ctx.lineTo(lX, lY);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(isSide ? 0 : 6, -40);
        ctx.lineTo(rX, rY);
        ctx.stroke();

        // Tênis
        ctx.fillStyle = '#FFF';
        ctx.fillRect(lX - 5, lY - 5, 10, 10);
        ctx.fillRect(rX - 5, rY - 5, 10, 10);
        ctx.fillStyle = this.colors.sec;
        ctx.fillRect(lX - 5, lY, 10, 5);
        ctx.fillRect(rX - 5, rY, 10, 5);

        // Saia
        ctx.fillStyle = this.colors.sec;
        ctx.beginPath();
        if (isSide) {
            ctx.moveTo(0, -70);
            ctx.lineTo(-18, -45);
            ctx.lineTo(18, -45);
        } else {
            ctx.moveTo(0, -70);
            ctx.lineTo(-22, -45);
            ctx.lineTo(22, -45);
        }
        ctx.fill();

        // Blusa
        ctx.fillStyle = this.colors.main;
        if (isSide) ctx.fillRect(-10, -95, 20, 25);
        else ctx.fillRect(-12, -95, 24, 25);

        // Braços
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#FFCCBC';
        const swing = Math.cos(this.animTimer) * 18;
        if (isSide) {
            ctx.beginPath();
            ctx.moveTo(0, -85);
            ctx.lineTo(swing, -55);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(-15, -85);
            ctx.lineTo(-20, -55 + swing * 0.5);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(15, -85);
            ctx.lineTo(20, -55 - swing * 0.5);
            ctx.stroke();
        }

        // Cabeça
        ctx.fillStyle = '#FFCCBC';
        ctx.beginPath();
        ctx.arc(0, -100, 14, 0, Math.PI * 2);
        ctx.fill();

        // Rosto frontal
        if (!isBack && !isSide) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-5, -102, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(5, -102, 3.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-5, -102, 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(5, -102, 1.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(255,0,0,0.1)';
            ctx.beginPath();
            ctx.arc(-8, -98, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(8, -98, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Cabelo
        ctx.fillStyle = this.colors.hair;
        ctx.beginPath();
        if (isBack) {
            ctx.arc(0, -100, 16, 0, Math.PI * 2);
        } else {
            ctx.arc(0, -102, 16, Math.PI, 0);
            ctx.lineTo(15, -90);
            ctx.lineTo(-15, -90);
        }
        ctx.fill();

        // Boina
        ctx.fillStyle = this.colors.sec;
        ctx.beginPath();
        if (isSide) ctx.ellipse(0, -112, 12, 8, 0, 0, Math.PI * 2);
        else ctx.ellipse(6, -112, 14, 8, -0.2, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Particle {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 20;
        this.vy = (Math.random() - 0.5) * 20;
        this.life = 1.0;
        this.type = type;
        this.rotation = Math.random() * Math.PI;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.8;
        this.life -= 0.02;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.globalAlpha = this.life;
        if (this.type === 'bone') {
            ctx.fillStyle = '#EEE';
            ctx.fillRect(-3, -8, 6, 16);
            ctx.beginPath();
            ctx.arc(0, -8, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 8, 4, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = '#D32F2F';
            ctx.beginPath();
            ctx.arc(0, 0, Math.random() * 6 + 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

// ---------- SISTEMA DE JOGO ----------

export function startGame() {
    mainMenu.style.display = 'none';
    gameContainer.style.display = 'block';
    loadLocalStorage();

    if (targets.length === 0 && pdfNames.length === 0) {
        for (let i = 0; i < 15; i++) pdfNames.push(`Alvo_${i + 1}.pdf`);
        recreateTargets();
    } else if (targets.length === 0 && pdfNames.length > 0) {
        recreateTargets();
    }

    resize();
    updateAmmo();
    updatePopulationBar();
    isPaused = false;
    lastTime = 0;
    requestAnimationFrame(loop);
}

export function returnToMenu() {
    saveLocalStorage();
    gameContainer.style.display = 'none';
    mainMenu.style.display = 'flex';
    isScopeActive = false;
    isPaused = true;
}

// Tornar a função global para o botão inline
// (Vite empacota como módulo, então anexamos manualmente)
window.startGame = startGame;
window.returnToMenu = returnToMenu;

// Upload de PDFs
fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) {
        files.forEach(f => {
            const name = f.name.replace('.pdf', '');
            pdfNames.push(name);
            targets.push(new Target(name, Math.random() > 0.5));
        });
        expandWorld();
        saveLocalStorage();
        updatePopulationBar();
        alert(`${files.length} Bonecos Adicionados!`);
    }
});

// JSON (salvar/carregar)
function saveLocalStorage() {
    const data = {
        score,
        pdfNames,
        targetsData: targets.map(t => ({
            name: t.name,
            isFemale: t.isFemale,
            x: t.x,
            y: t.y,
            colors: t.colors,
            active: t.active
        }))
    };
    localStorage.setItem('sniperV4PopData', JSON.stringify(data));
}

function loadLocalStorage() {
    const d = localStorage.getItem('sniperV4PopData');
    if (d) {
        const data = JSON.parse(d);
        score = data.score || 0;
        scoreEl.innerText = score;
        pdfNames = data.pdfNames || [];
        if (data.targetsData) {
            targets = [];
            data.targetsData.forEach(td => targets.push(new Target(null, null, td)));
            expandWorld();
        }
    }
}

function downloadJSON() {
    const data = {
        score,
        pdfNames,
        targetsData: targets.map(t => ({
            name: t.name,
            isFemale: t.isFemale,
            x: t.x,
            y: t.y,
            colors: t.colors,
            active: t.active
        }))
    };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sniper_save.json';
    a.click();
    URL.revokeObjectURL(url);
}

function loadJSON(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        try {
            const data = JSON.parse(ev.target?.result);
            score = data.score || 0;
            scoreEl.innerText = score;
            pdfNames = data.pdfNames || [];
            targets = [];
            if (data.targetsData) data.targetsData.forEach(td => targets.push(new Target(null, null, td)));
            else recreateTargets();
            expandWorld();
            updatePopulationBar();
            alert('Carregado!');
        } catch (err) {
            alert('Erro JSON');
        }
    };
    reader.readAsText(file);
}

window.downloadJSON = downloadJSON;
jsonInputGame.addEventListener('change', loadJSON);

function recreateTargets() {
    targets = [];
    pdfNames.forEach(n => targets.push(new Target(n, Math.random() > 0.5)));
    expandWorld();
}

function expandWorld() {
    worldWidth = Math.max(3000, targets.length * 100);
}

function updatePopulationBar() {
    const total = targets.length;
    const alive = targets.filter(t => t.active).length;
    const pct = total === 0 ? 0 : (alive / total) * 100;
    popBar.style.width = `${pct}%`;
    if (pct < 30) popBar.style.background = '#F44336';
    else if (pct < 60) popBar.style.background = '#FFEB3B';
    else popBar.style.background = '#4CAF50';
}

// ---------- LOOP ----------

let lastTime = 0;

function loop(timestamp) {
    if (isPaused) return;
    const dt = (timestamp - lastTime || 16) / 1000;
    lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(loop);
}

function update(dt) {
    if (panicMode) {
        panicTimer -= dt;
        if (panicTimer <= 0) panicMode = false;
    }

    if (cameraX < 0) cameraX = 0;
    if (cameraX > worldWidth - width / globalScale) cameraX = worldWidth - width / globalScale;

    recoil *= 0.85;

    targets.forEach(t => t.update(dt));

    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].life <= 0) particles.splice(i, 1);
    }
}

function draw() {
    ctx.fillStyle = '#81D4FA';
    ctx.fillRect(0, 0, width, height);

    // Desenha mundo com a mesma câmera em todos os modos
    ctx.save();
    ctx.translate(width / 2, height - 50);
    ctx.scale(globalScale, globalScale);
    ctx.translate(-width / 2, -WALK_MAX_Y);
    ctx.translate(-cameraX, 0);
    drawWorld();
    ctx.restore();

    if (isScopeActive) {
        const r = 170; // mira um pouco menor
        const cx = mouseX;
        const cy = mouseY - recoil;

        // Escurece tudo menos o círculo da mira
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.beginPath();
        ctx.rect(0, 0, width, height);
        ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
        ctx.fill('evenodd');

        drawScopeHUD(cx, cy, r);
        ctx.restore();
    } else {
        // Mira simples fora do scope
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mouseX - 10, mouseY);
        ctx.lineTo(mouseX + 10, mouseY);
        ctx.moveTo(mouseX, mouseY - 10);
        ctx.lineTo(mouseX, mouseY + 10);
        ctx.stroke();
    }
}

function drawWorld() {
    const blockW = 600;
    const blocks = Math.ceil(worldWidth / blockW);
    for (let i = 0; i < blocks; i++) drawBlock(i * blockW);

    ctx.fillStyle = '#9E9E9E';
    ctx.fillRect(0, WALK_MIN_Y, worldWidth, WALK_MAX_Y - WALK_MIN_Y + 200);

    targets.sort((a, b) => a.y - b.y);
    targets.forEach(t => t.draw(ctx));
    particles.forEach(p => p.draw(ctx));

    for (let i = 0; i < blocks; i++) {
        if (i % 2 === 0) drawTree(i * blockW + 50);
        if (i % 3 === 0) drawHydrant(i * blockW + 400);
    }
}

function drawBlock(x) {
    const bgY = WALK_MIN_Y;
    ctx.fillStyle = '#FFECB3';
    ctx.fillRect(x, bgY - 700, 600, 700);
    ctx.fillStyle = '#D7CCC8';
    ctx.fillRect(x, bgY - 200, 600, 200);
    const ty = bgY - 200;
    for (let k = 0; k < 600; k += 40) {
        ctx.fillStyle = (k % 80 === 0) ? '#D32F2F' : '#FFF';
        ctx.beginPath();
        ctx.moveTo(x + k, ty);
        ctx.lineTo(x + k + 40, ty);
        ctx.lineTo(x + k + 40, ty + 40);
        ctx.arc(x + k + 20, ty + 40, 20, 0, Math.PI);
        ctx.fill();
    }
    ctx.fillStyle = '#81D4FA';
    for (let j = 0; j < 3; j++) ctx.fillRect(x + 50 + j * 180, bgY - 150, 140, 100);
}

function drawTree(x) {
    const y = WALK_MIN_Y;
    ctx.fillStyle = '#795548';
    ctx.fillRect(x, y - 80, 20, 80);
    ctx.fillStyle = '#4CAF50';
    ctx.beginPath();
    ctx.arc(x + 10, y - 100, 50, 0, Math.PI * 2);
    ctx.fill();
}

function drawHydrant(x) {
    const y = WALK_MIN_Y + 20;
    ctx.fillStyle = '#F44336';
    ctx.fillRect(x, y - 30, 20, 30);
    ctx.beginPath();
    ctx.arc(x + 10, y - 30, 10, Math.PI, 0);
    ctx.fill();
}

function drawScopeHUD(cx, cy, r) {
    ctx.lineWidth = 120;
    ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 60, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    ctx.fillStyle = 'red';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
}

// ---------- INPUT ----------

// Bloqueia menu de contexto
window.addEventListener('contextmenu', e => e.preventDefault());

window.addEventListener('mousedown', e => {
    if (isPaused && e.target.tagName !== 'CANVAS') return;
    if (e.button === 0 && isScopeActive) shoot();
    if (e.button === 2) {
        isScopeActive = !isScopeActive;
    }
});

window.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

window.addEventListener('wheel', e => {
    cameraX += e.deltaY * 0.5;
});

window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k === 'a') {
        zoom = Math.min(zoom + 0.5, 12);
        zoomEl.innerText = zoom.toFixed(1);
    }
    if (k === 'd') {
        zoom = Math.max(zoom - 0.5, 1.5);
        zoomEl.innerText = zoom.toFixed(1);
    }
    if (k === 'r') reload();
    if (k === 'escape') returnToMenu();
});

function shoot() {
    if (ammo <= 0 || isReloading) return;
    ammo--;
    updateAmmo();
    recoil = 40;

    // Converte posição da mira (mouse) para coordenadas do mundo
    const S = globalScale;
    const sx = mouseX;
    const sy = mouseY;
    const aimX = cameraX + (width / 2) + (sx - width / 2) / S;
    const aimY = WALK_MAX_Y + (sy - (height - 50)) / S;

    for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        if (!t.active) continue;
        const scale = (t.y - WALK_MIN_Y + 600) / 1000;
        const sw = 40 * scale;
        const sh = 100 * scale;
        if (Math.abs(t.x - aimX) < sw && Math.abs((t.y - sh / 2) - aimY) < sh) {
            kill(t);
            break;
        }
    }
}

function kill(t) {
    t.active = false;
    score++;
    scoreEl.innerText = score;

    msgArea.style.display = 'block';
    setTimeout(() => (msgArea.style.display = 'none'), 1000);

    toastyGuy.style.bottom = '0';
    setTimeout(() => (toastyGuy.style.bottom = '-300px'), 1200);

    for (let i = 0; i < 30; i++) particles.push(new Particle(t.x, t.y - 50, 'blood'));
    for (let i = 0; i < 6; i++) particles.push(new Particle(t.x, t.y - 50, 'bone'));

    panicMode = true;
    panicTimer = 5.0;
    updatePopulationBar();
    saveLocalStorage();
}

function reload() {
    if (isReloading) return;
    isReloading = true;
    reloadWarn.style.display = 'block';
    reloadWarn.innerText = 'RECARREGANDO...';
    setTimeout(() => {
        ammo = 5;
        isReloading = false;
        reloadWarn.style.display = 'none';
        updateAmmo();
    }, 1000);
}

function updateAmmo() {
    ammoBar.innerHTML = '';
    for (let i = 0; i < ammo; i++) {
        const b = document.createElement('div');
        b.className = 'bullet';
        ammoBar.appendChild(b);
    }
    if (ammo === 0) {
        reloadWarn.style.display = 'block';
        reloadWarn.innerText = "APERTE 'R'";
    }
}

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resize);
resize();
