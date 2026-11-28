return {
    scene,
    camera,
    renderer,
    player,
    shoot,
    setMovement(x, y) {
        joystickX = x;
        joystickY = y;
    }
};import * as THREE from "../vendor/three.module.js";

export function createWorld(container) {
    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0x160727);
    scene.fog = new THREE.Fog(0x160727, 35, 150);

    const camera = new THREE.PerspectiveCamera(
        70,
        container.clientWidth / container.clientHeight,
        0.1,
        300
    );

    const renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: "low-power"
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = false;

    container.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.HemisphereLight(0xbca0ff, 0x160820, 2));

    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(30, 60, 20);
    scene.add(sun);

    // Ground
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(300, 300),
        new THREE.MeshStandardMaterial({
            color: 0x211033,
            roughness: 1
        })
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    scene.add(ground);

    // Neon road
    const road = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 300),
        new THREE.MeshStandardMaterial({ color: 0x10091c })
    );

    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    scene.add(road);

    // Road lights
    for (let z = -140; z <= 140; z += 10) {
        const light = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, 0.08, 2),
            new THREE.MeshBasicMaterial({ color: 0xa855f7 })
        );

        light.position.set(0, 0.08, z);
        scene.add(light);
    }

    // Futuristic buildings
    const buildingMaterials = [
        0x35105c,
        0x24103e,
        0x42146a,
        0x17102b
    ];

    for (let i = 0; i < 65; i++) {
        const width = 4 + Math.random() * 5;
        const height = 8 + Math.random() * 25;
        const depth = 4 + Math.random() * 5;

        const building = new THREE.Mesh(
            new THREE.BoxGeometry(width, height, depth),
            new THREE.MeshStandardMaterial({
                color: buildingMaterials[
                    Math.floor(Math.random() * buildingMaterials.length)
                ],
                roughness: 0.8
            })
        );

        const side = Math.random() < 0.5 ? -1 : 1;

        building.position.set(
            side * (13 + Math.random() * 45),
            height / 2,
            (Math.random() - 0.5) * 270
        );

        scene.add(building);
    }

    // Player
    const player = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.55, 1.5, 8),
        new THREE.MeshStandardMaterial({
            color: 0x00ffff,
            emissive: 0x004455
        })
    );

    body.position.y = 1;
    player.add(body);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xc084fc })
    );

    head.position.y = 2;
    player.add(head);

    player.position.set(0, 0, 8);
    scene.add(player);

    // Enemy characters
    // Enemy characters
    const enemies = [];

    for (let i = 0; i < 5; i++) {
        const enemy = new THREE.Group();
        enemy.userData.health = 100;
        enemy.userData.maxHealth = 100;
        enemy.userData.isBoss = false;

        const enemyBody = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.55, 1.4, 8),
            new THREE.MeshStandardMaterial({
                color: 0xff2244,
                emissive: 0x550011
            })
        );

        enemyBody.position.y = 0.8;
        enemy.add(enemyBody);

        const enemyHead = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 8, 8),
            new THREE.MeshStandardMaterial({
                color: 0xff6688,
                emissive: 0x330011
            })
        );

        enemyHead.position.y = 1.8;
        enemy.add(enemyHead);

        enemy.position.set(
            (Math.random() - 0.5) * 35,
            0,
            -15 - Math.random() * 35
        );

        scene.add(enemy);
        enemies.push(enemy);
    } 
    // Boss character
    const boss = new THREE.Group();

    boss.userData.health = 350;
    boss.userData.maxHealth = 350;
    boss.userData.isBoss = true;

    const bossBody = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1.2, 3, 8),
        new THREE.MeshStandardMaterial({
            color: 0x9900ff,
            emissive: 0x440088
        })
    );

    bossBody.position.y = 1.5;
    boss.add(bossBody);

    const bossHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 8, 8),
        new THREE.MeshStandardMaterial({
            color: 0xff0055,
            emissive: 0x660022
        })
    );

    bossHead.position.y = 3.5;
    boss.add(bossHead);

    boss.position.set(0, 0, -55);

    scene.add(boss);
    enemies.push(boss);   
    // Active bullets
    const bullets = []; 
// Camera
    let cameraYaw = 0;
    let cameraPitch = 0.2;
    let dragging = false;
    let previousX = 0;
    let previousY = 0;

    renderer.domElement.addEventListener("pointerdown", event => {
        dragging = true;
        previousX = event.clientX;
        previousY = event.clientY;
        renderer.domElement.setPointerCapture(event.pointerId);
    });

    renderer.domElement.addEventListener("pointermove", event => {
        if (!dragging) return;

        cameraYaw -= (event.clientX - previousX) * 0.006;
        cameraPitch -= (event.clientY - previousY) * 0.004;

        cameraPitch = Math.max(-0.4, Math.min(0.8, cameraPitch));

        previousX = event.clientX;
        previousY = event.clientY;
    });

    renderer.domElement.addEventListener("pointerup", () => {
        dragging = false;
    });

    renderer.domElement.addEventListener("pointercancel", () => {
        dragging = false;
    });

    // Keyboard movement
    const keys = {};
let joystickX = 0;
let joystickY = 0;

    window.addEventListener("keydown", event => {
        keys[event.key.toLowerCase()] = true;
    });

    window.addEventListener("keyup", event => {
        keys[event.key.toLowerCase()] = false;
    });

    // Game loop
    function animate() {
        requestAnimationFrame(animate);

        const speed = 0.12;

        if (keys.w || keys.arrowup) {
            player.position.z -= Math.cos(cameraYaw) * speed;
            player.position.x -= Math.sin(cameraYaw) * speed;
        }

        if (keys.s || keys.arrowdown) {
            player.position.z += Math.cos(cameraYaw) * speed;
            player.position.x += Math.sin(cameraYaw) * speed;
        }

        if (keys.a || keys.arrowleft) {
            player.position.x -= Math.cos(cameraYaw) * speed;
            player.position.z += Math.sin(cameraYaw) * speed;
        }

        if (keys.d || keys.arrowright) {
            player.position.x += Math.cos(cameraYaw) * speed;
            player.position.z -= Math.sin(cameraYaw) * speed;
        }

        enemies.forEach(enemy => {
// Virtual joystick movement
if (joystickX !== 0 || joystickY !== 0) {
    const forward = -joystickY;
    const right = joystickX;

    player.position.x += (
        -Math.sin(cameraYaw) * forward +
        Math.cos(cameraYaw) * right
    ) * speed;

    player.position.z += (
        -Math.cos(cameraYaw) * forward -
        Math.sin(cameraYaw) * right
    ) * speed;
}
// Enemy chase system
        enemies.forEach(enemy => {
            const dx = player.position.x - enemy.position.x;
            const dz = player.position.z - enemy.position.z;
            const distanceToPlayer = Math.hypot(dx, dz);

            if (distanceToPlayer > 1.8) {
                enemy.position.x += (dx / distanceToPlayer) * 0.025;
                enemy.position.z += (dz / distanceToPlayer) * 0.025;
            }

            enemy.lookAt(
                player.position.x,
                enemy.position.y,
                player.position.z
            );
        });
        const distance = 9;

        camera.position.set(
            player.position.x + Math.sin(cameraYaw) * distance,
            player.position.y + 4 + cameraPitch * 5,
            player.position.z + Math.cos(cameraYaw) * distance
        );

        camera.lookAt(
            player.position.x,
            player.position.y + 1.2,
            player.position.z
        );

        // Bullet movement and enemy damage
        for (let b = bullets.length - 1; b >= 0; b--) {
            const bullet = bullets[b];

            bullet.position.add(bullet.userData.velocity);
            bullet.userData.life--;

            let hit = false;

            for (let e = enemies.length - 1; e >= 0; e--) {
                const enemy = enemies[e];

                const dx = bullet.position.x - enemy.position.x;
                const dz = bullet.position.z - enemy.position.z;

                if (Math.hypot(dx, dz) < 1.5) {
                    const damage = enemy.userData.isBoss ? 15 : 25;
                    enemy.userData.health -= damage;
                    hit = true;

                    if (enemy.userData.health <= 0) {
                        scene.remove(enemy);
                        enemies.splice(e, 1);
                    }

                    break;
                }
            }

            if (hit || bullet.position.distanceTo(player.position) > 100 || bullet.userData.life <= 0) {
                scene.remove(bullet);
                bullet.geometry.dispose();
                bullet.material.dispose();
                bullets.splice(b, 1);
            }
        }        
renderer.render(scene, camera);
    }

    function resize() {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
    }

    window.addEventListener("resize", resize);

    animate();

    function shoot() {
        const direction = new THREE.Vector3(
            Math.sin(cameraYaw),
            0,
            -Math.cos(cameraYaw)
        );

        const bullet = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0x00ffff })
        );

        bullet.position.copy(player.position);
        bullet.position.y += 1.2;
        bullet.userData.velocity = direction.multiplyScalar(0.8);
        bullet.userData.life = 90;

        scene.add(bullet);
        bullets.push(bullet);
    }

    return { scene, camera, renderer, player, shoot };}

