const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = 600;
canvas.height = 400;

const panels = [
    "mainMenu",
    "difficultyMenu",
    "settingsPanel",
    "scoresPanel",
    "skinsPanel",
    "multiplayerPanel"
];

let gameStarted = false;
let gameOver = false;
let score = 0;
let health = 100;
let lastDamage = 0;
let difficulty = "Medium";
let playerColor = "#00ffff";

const difficulties = {
    Easy: { speed: 0.7, damage: 5, count: 3, health: 150 },
    Medium: { speed: 1.2, damage: 10, count: 5, health: 100 },
    Hard: { speed: 1.8, damage: 15, count: 7, health: 100 },
    Extreme: { speed: 2.5, damage: 20, count: 9, health: 100 },
    Impossible: { speed: 3.2, damage: 25, count: 12, health: 100 }
};

let player = { x: 300, y: 200, size: 12, speed: 3 };
let bullets = [];
let enemies = [];
let keys = { up: false, down: false, left: false, right: false };

function showPanel(id) {
    panels.forEach(panel => {
        document.getElementById(panel).classList.add("hidden");
    });

    document.getElementById("gameScreen").classList.add("hidden");
    document.getElementById(id).classList.remove("hidden");
    gameStarted = false;
}

document.getElementById("playBtn").onclick = () => {
    playTone(500, 0.08);
    showPanel("difficultyMenu");
};

document.getElementById("settingsBtn").onclick = () => {
    playTone(450, 0.08);
    showPanel("settingsPanel");
};

document.getElementById("scoresBtn").onclick = () => {
    playTone(450, 0.08);
    updateHighScores();
    showPanel("scoresPanel");
};

document.getElementById("skinsBtn").onclick = () => {
    playTone(450, 0.08);
    showPanel("skinsPanel");
};

document.getElementById("multiplayerBtn").onclick = () => {
    playTone(450, 0.08);
    showPanel("multiplayerPanel");
};

document.querySelectorAll(".back-btn[data-back]").forEach(button => {
    button.onclick = () => {
        playTone(400, 0.08);
        showPanel(button.dataset.back);
    };
});
const soundToggle = document.getElementById("soundToggle");
const volumeControl = document.getElementById("volumeControl");

let audioContext = null;

function playTone(frequency, duration) {
    if (!soundToggle.checked || Number(volumeControl.value) === 0) return;

    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(
            Number(volumeControl.value) / 100 * 0.12,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
        console.log("Sound unavailable:", error);
    }
}

document.querySelectorAll(".skin").forEach(button => {
    button.onclick = () => {
        playerColor = button.dataset.skin;
        playTone(650, 0.12);

        document.querySelectorAll(".skin").forEach(skin => {
            skin.style.borderColor = "#c084fc";
        });

        button.style.borderColor = "#ffffff";
    };
});function saveHighScore() {
    try {
        let scores = JSON.parse(
            localStorage.getItem("neonBattleHighScores") || "[]"
        );

        scores.push({
            score: score,
            difficulty: difficulty,
            date: new Date().toLocaleDateString()
        });

        scores.sort((a, b) => b.score - a.score);
        scores = scores.slice(0, 5);

        localStorage.setItem(
            "neonBattleHighScores",
            JSON.stringify(scores)
        );
    } catch (error) {
        console.log("Could not save high score:", error);
    }
}

function updateHighScores() {
    const display = document.getElementById("highScores");

    try {
        const scores = JSON.parse(
            localStorage.getItem("neonBattleHighScores") || "[]"
        );

        if (scores.length === 0) {
            display.textContent = "No scores yet!";
            return;
        }

        display.innerHTML = scores.map((item, index) =>
            `${index + 1}. ${item.score} points — ${item.difficulty}`
        ).join("<br>");
    } catch (error) {
        display.textContent = "Scores unavailable.";
    }
}
document.querySelectorAll(".difficulty").forEach(button => {
    button.onclick = () => {
        difficulty = button.dataset.level;
        startGame();
    };
});

function startGame() {
    const settings = difficulties[difficulty];

    score = 0;
    health = settings.health;
    lastDamage = 0;
    gameOver = false;

    player.x = 300;
    player.y = 200;

    bullets = [];
    enemies = [];

    for (let i = 0; i < settings.count; i++) {
        spawnEnemy();
    }

    keys = { up: false, down: false, left: false, right: false };

    showGameScreen();
    playTone(600, 0.15);
}

function showGameScreen() {
    panels.forEach(panel => {
        document.getElementById(panel).classList.add("hidden");
    });

    document.getElementById("gameScreen").classList.remove("hidden");
    gameStarted = true;
}

document.getElementById("menuBtn").onclick = () => {
    keys = { up: false, down: false, left: false, right: false };
    showPanel("mainMenu");
};
function spawnEnemy() {
    let side = Math.floor(Math.random() * 4);
    let x, y;

    if (side === 0) {
        x = Math.random() * canvas.width;
        y = 0;
    } else if (side === 1) {
        x = canvas.width;
        y = Math.random() * canvas.height;
    } else if (side === 2) {
        x = Math.random() * canvas.width;
        y = canvas.height;
    } else {
        x = 0;
        y = Math.random() * canvas.height;
    }

    enemies.push({ x, y, size: 12 });
}

canvas.addEventListener("pointerdown", event => {
    if (!gameStarted || gameOver) {
        if (gameOver) showPanel("difficultyMenu");
        return;
    }

    const rect = canvas.getBoundingClientRect();

    const targetX =
        (event.clientX - rect.left) * canvas.width / rect.width;

    const targetY =
        (event.clientY - rect.top) * canvas.height / rect.height;

    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const distance = Math.sqrt(dx * dx + dy * dy) || 1;

    bullets.push({
        x: player.x,
        y: player.y,
        dx: dx / distance * 7,
        dy: dy / distance * 7
    });

    playTone(750, 0.06);
});
function setupControl(id, direction) {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown", event => {
        event.preventDefault();
        keys[direction] = true;
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach(type => {
        button.addEventListener(type, () => {
            keys[direction] = false;
        });
    });
}

setupControl("up", "up");
setupControl("down", "down");
setupControl("left", "left");
setupControl("right", "right");

window.addEventListener("pointerup", () => {
    keys = { up: false, down: false, left: false, right: false };
});
function update() {
    if (!gameStarted || gameOver) return;

    const settings = difficulties[difficulty];

    if (keys.up) player.y -= player.speed;
    if (keys.down) player.y += player.speed;
    if (keys.left) player.x -= player.speed;
    if (keys.right) player.x += player.speed;

    player.x = Math.max(player.size, Math.min(canvas.width - player.size, player.x));
    player.y = Math.max(player.size, Math.min(canvas.height - player.size, player.y));

    bullets.forEach(bullet => {
        bullet.x += bullet.dx;
        bullet.y += bullet.dy;
    });

    bullets = bullets.filter(bullet =>
        bullet.x >= 0 &&
        bullet.x <= canvas.width &&
        bullet.y >= 0 &&
        bullet.y <= canvas.height
    );

    enemies.forEach(enemy => {
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;

        enemy.x += dx / distance * settings.speed;
        enemy.y += dy / distance * settings.speed;

        if (distance < player.size + enemy.size) {
            const now = Date.now();

            if (now - lastDamage >= 700) {
                health -= settings.damage;
                lastDamage = now;
                playTone(180, 0.15);
            }
        }
    });

    bullets.forEach(bullet => {
        enemies.forEach(enemy => {
            const dx = bullet.x - enemy.x;
            const dy = bullet.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < enemy.size + 5 && !enemy.dead && !bullet.dead) {
                enemy.dead = true;
                bullet.dead = true;
                score += 10;
                playTone(900, 0.08);
            }
        });
    });

    bullets = bullets.filter(bullet => !bullet.dead);
    enemies = enemies.filter(enemy => !enemy.dead);

    while (enemies.length < settings.count) {
        spawnEnemy();
    }

    if (health <= 0) {
        health = 0;
        gameOver = true;
        saveHighScore();
        playTone(150, 0.5);
    }
}
function draw() {
    if (!gameStarted) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Purple background grid
    ctx.strokeStyle = "rgba(168, 85, 247, 0.18)";
    ctx.lineWidth = 1;

    for (let x = 0; x < canvas.width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Player
    ctx.shadowBlur = 15;
    ctx.shadowColor = playerColor;
    ctx.fillStyle = playerColor;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.size, 0, Math.PI * 2);
    ctx.fill();

    // Bullets
    ctx.shadowColor = "#ffff00";
    ctx.fillStyle = "#ffff00";

    bullets.forEach(bullet => {
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
        ctx.fill();
    });

    // Enemies
    ctx.shadowColor = "#ff3377";
    ctx.fillStyle = "#ff3377";

    enemies.forEach(enemy => {
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, enemy.size, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.shadowBlur = 0;

    // Score and difficulty
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px Arial";
    ctx.fillText("SCORE: " + score, 15, 25);
    ctx.fillText("MODE: " + difficulty.toUpperCase(), 15, 48);

    // Health bar
    const maxHealth = difficulties[difficulty].health;
    const barWidth = 160;
    const healthWidth = Math.max(0, barWidth * health / maxHealth);

    ctx.fillStyle = "#35105c";
    ctx.fillRect(420, 15, barWidth, 15);

    ctx.fillStyle = "#00ff99";
    ctx.fillRect(420, 15, healthWidth, 15);

    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(420, 15, barWidth, 15);

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";
    ctx.fillText("HP: " + health, 420, 45);

    // Game over
    if (gameOver) {
        ctx.fillStyle = "rgba(5, 0, 15, 0.82)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.textAlign = "center";
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#c084fc";
        ctx.fillStyle = "#e7c5ff";
        ctx.font = "bold 38px Arial";
        ctx.fillText("GAME OVER", 300, 170);

        ctx.shadowBlur = 0;
        ctx.font = "bold 22px Arial";
        ctx.fillText("FINAL SCORE: " + score, 300, 215);

        ctx.font = "16px Arial";
        ctx.fillText("TAP TO SELECT DIFFICULTY", 300, 265);

        ctx.textAlign = "left";
    }
}
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();



