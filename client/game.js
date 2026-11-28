const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = 600;
canvas.height = 400;

const difficulties = {
    Easy:       { speed: 0.7, damage: 5,  count: 3, health: 150 },
    Medium:     { speed: 1.2, damage: 10, count: 5, health: 100 },
    Hard:       { speed: 1.8, damage: 15, count: 7, health: 100 },
    Extreme:    { speed: 2.5, damage: 20, count: 9, health: 100 },
    Impossible: { speed: 3.2, damage: 25, count: 12, health: 100 }
};

const player = {
    x: 300,
    y: 200,
    size: 15,
    speed: 4,
    health: 100
};

let keys = {};
let bullets = [];
let enemies = [];
let score = 0;
let gameOver = false;
let gameStarted = false;
let lastDamage = 0;
let difficulty = "Medium";

function spawnEnemy() {
    const config = difficulties[difficulty];
    let side = Math.floor(Math.random() * 4);
    let x = side === 0 ? 0 : side === 1 ? 600 : Math.random() * 600;
    let y = side === 2 ? 0 : side === 3 ? 400 : Math.random() * 400;

    enemies.push({
        x, y,
        size: 13,
        speed: config.speed
    });
}

function startGame(level) {
    difficulty = level;
    const config = difficulties[level];

    player.x = 300;
    player.y = 200;
    player.health = config.health;

    bullets = [];
    enemies = [];
    score = 0;
    gameOver = false;
    gameStarted = true;
    lastDamage = 0;

    for (let i = 0; i < config.count; i++) spawnEnemy();
}

function shoot(e) {
    if (!gameStarted || gameOver) return;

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
    ctx.strokeStyle = "#35105c";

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
    if (!gameStarted || gameOver) return;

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

    const now = Date.now();
    const config = difficulties[difficulty];

    enemies.forEach(enemy => {
        if (Math.hypot(player.x - enemy.x, player.y - enemy.y) < 28) {
            if (now - lastDamage > 700) {
                player.health -= config.damage;
                lastDamage = now;
            }
        }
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

    while (enemies.length < config.count) spawnEnemy();

    if (player.health <= 0) {
        player.health = 0;
        gameOver = true;
    }
}

function drawMenu() {
    ctx.fillStyle = "rgba(8, 3, 20, 0.96)";
    ctx.fillRect(0, 0, 600, 400);

    ctx.textAlign = "center";
    ctx.fillStyle = "#e7c5ff";
    ctx.font = "bold 34px Arial";
    ctx.fillText("NEON BATTLE", 300, 65);

    ctx.fillStyle = "#c084fc";
    ctx.font = "18px Arial";
    ctx.fillText("SELECT DIFFICULTY", 300, 110);

    const options = [
        { name: "Easy", color: "#22ff99", y: 155 },
        { name: "Medium", color: "#55bbff", y: 200 },
        { name: "Hard", color: "#ffbb33", y: 245 },
        { name: "Extreme", color: "#ff4455", y: 290 },
        { name: "Impossible", color: "#cc66ff", y: 335 }
    ];

    options.forEach(option => {
        ctx.fillStyle = option.color;
        ctx.shadowColor = option.color;
        ctx.shadowBlur = 12;
        ctx.font = "bold 23px Arial";
        ctx.fillText(option.name.toUpperCase(), 300, option.y);
    });

    ctx.shadowBlur = 0;
    ctx.textAlign = "left";
}

function draw() {
    ctx.clearRect(0, 0, 600, 400);
    drawGrid();

    if (!gameStarted) {
        drawMenu();
        requestAnimationFrame(draw);
        return;
    }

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
    ctx.fillText("HP: " + player.health, 450, 30);
    ctx.font = "14px Arial";
    ctx.fillText("MODE: " + difficulty.toUpperCase(), 15, 65);

    ctx.fillStyle = "#35105c";
    ctx.fillRect(15, 45, 160, 12);
    ctx.fillStyle = player.health > 30 ? "#00ff99" : "#ff3355";
    ctx.fillRect(15, 45, 160 * player.health / difficulties[difficulty].health, 12);

    if (gameOver) {
        ctx.fillStyle = "rgba(5, 0, 15, 0.88)";
        ctx.fillRect(0, 0, 600, 400);

        ctx.textAlign = "center";
        ctx.fillStyle = "#ff44dd";
        ctx.font = "bold 42px Arial";
        ctx.fillText("GAME OVER", 300, 160);

        ctx.fillStyle = "#ffffff";
        ctx.font = "22px Arial";
        ctx.fillText("Final Score: " + score, 300, 210);

        ctx.fillStyle = "#c084fc";
        ctx.font = "18px Arial";
        ctx.fillText("TAP TO SELECT DIFFICULTY", 300, 265);
        ctx.textAlign = "left";
    }

    requestAnimationFrame(draw);
}

canvas.addEventListener("pointerdown", e => {
    if (!gameStarted || gameOver) {
        if (gameOver) {
            gameStarted = false;
            gameOver = false;
            return;
        }

        const rect = canvas.getBoundingClientRect();
        const y = (e.clientY - rect.top) * canvas.height / rect.height;

        if (y >= 130 && y < 178) startGame("Easy");
        else if (y >= 178 && y < 222) startGame("Medium");
        else if (y >= 222 && y < 267) startGame("Hard");
        else if (y >= 267 && y < 312) startGame("Extreme");
        else if (y >= 312 && y <= 365) startGame("Impossible");
    }
});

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
