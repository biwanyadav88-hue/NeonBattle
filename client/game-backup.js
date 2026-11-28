const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = 600;
canvas.height = 400;

const player = {
    x: 300,
    y: 200,
    size: 15,
    speed: 4
};

let keys = {};
let bullets = [];
let enemies = [];
let score = 0;

function spawnEnemy() {
    enemies.push({
        x: Math.random() * 550 + 25,
        y: Math.random() * 350 + 25,
        size: 13,
        speed: 1.2
    });
}

for (let i = 0; i < 5; i++) spawnEnemy();

function shoot(e) {
    const rect = canvas.getBoundingClientRect();

    const targetX = (e.clientX - rect.left) * canvas.width / rect.width;
    const targetY = (e.clientY - rect.top) * canvas.height / rect.height;

    let dx = targetX - player.x;
    let dy = targetY - player.y;
    let length = Math.hypot(dx, dy) || 1;

    bullets.push({
        x: player.x,
        y: player.y,
        dx: dx / length * 7,
        dy: dy / length * 7
    });
}

canvas.addEventListener("pointerdown", shoot);

function drawGrid() {
    ctx.strokeStyle = "#182044";

    for (let x = 0; x < 600; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 400);
        ctx.stroke();
    }

    for (let y = 0; y < 400; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(600, y);
        ctx.stroke();
    }
}

function drawPlayer() {
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#00ffff";
    ctx.fillStyle = "#00ffff";

    ctx.beginPath();
    ctx.arc(player.x, player.y, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
}

function update() {
    if (keys.up) player.y -= player.speed;
    if (keys.down) player.y += player.speed;
    if (keys.left) player.x -= player.speed;
    if (keys.right) player.x += player.speed;

    player.x = Math.max(15, Math.min(585, player.x));
    player.y = Math.max(15, Math.min(385, player.y));

    bullets.forEach(b => {
        b.x += b.dx;
        b.y += b.dy;
    });

    bullets = bullets.filter(b =>
        b.x > 0 && b.x < 600 && b.y > 0 && b.y < 400
    );

    enemies.forEach(enemy => {
        let dx = player.x - enemy.x;
        let dy = player.y - enemy.y;
        let distance = Math.hypot(dx, dy) || 1;

        enemy.x += dx / distance * enemy.speed;
        enemy.y += dy / distance * enemy.speed;
    });

    bullets.forEach(b => {
        enemies.forEach(enemy => {
            if (Math.hypot(b.x - enemy.x, b.y - enemy.y) < 22) {
                enemy.x = -100;
                b.x = -100;
                score += 10;
            }
        });
    });

    enemies = enemies.filter(e => e.x !== -100);

    while (enemies.length < 5) spawnEnemy();
}

function draw() {
    ctx.clearRect(0, 0, 600, 400);

    drawGrid();
    update();
    drawPlayer();

    ctx.fillStyle = "#ffff00";
    ctx.shadowColor = "#ffff00";
    ctx.shadowBlur = 15;

    bullets.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.fillStyle = "#ff00ff";
    ctx.shadowColor = "#ff00ff";

    enemies.forEach(e => {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "20px Arial";
    ctx.fillText("SCORE: " + score, 15, 30);

    requestAnimationFrame(draw);
}

["up", "down", "left", "right"].forEach(direction => {
    const button = document.getElementById(direction);

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        keys[direction] = true;
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach(event => {
        button.addEventListener(event, () => {
            keys[direction] = false;
        });
    });
});

draw();
