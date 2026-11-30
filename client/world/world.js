import * as THREE from "../vendor/three.module.js";
import { GLTFLoader } from "../vendor/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "../vendor/utils/SkeletonUtils.js";


export function createWorld(container) {
    // GLB character loading and animation
    const characterLoader = new GLTFLoader();
    const characterTemplates = new Map();
    const characterMixers = [];
    const animationClock = new THREE.Clock();

    function getCharacterTemplate(type) {
        if (!characterTemplates.has(type)) {
            const files = {
                soldier: "soldier.glb",
                zombie: "zombie.glb",
                boss: "boss.glb"
            };
            const url = new URL("../assets/characters/" + files[type], import.meta.url).href;
            const promise = characterLoader.loadAsync(url).catch(error => {
                characterTemplates.delete(type);
                throw error;
            });
            characterTemplates.set(type, promise);
        }
        return characterTemplates.get(type);
    }

    function setCharacterAnimation(target, state) {
        const actions = target.userData.characterActions;
        if (!actions) return;
        const action = actions[state] || actions.idle || actions.walk;
        if (!action || target.userData.activeCharacterAction === action) return;
        const previous = target.userData.activeCharacterAction;
        if (previous) previous.fadeOut(0.18);
        action.reset().fadeIn(0.18).play();
        target.userData.activeCharacterAction = action;
    }

    function attachCharacterModel(type, target, fallbackParts, targetHeight) {
        getCharacterTemplate(type).then(gltf => {
            if (!target.parent) return;

            const model = cloneSkinned(gltf.scene);
            const bounds = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            bounds.getSize(size);

            if (size.y <= 0.001) throw new Error("Invalid model height: " + type);

            model.scale.setScalar(targetHeight / size.y);

            const fitted = new THREE.Box3().setFromObject(model);
            const center = new THREE.Vector3();
            fitted.getCenter(center);

            model.position.set(-center.x, -fitted.min.y, -center.z);
            target.add(model);

            const mixer = new THREE.AnimationMixer(model);
            const clips = gltf.animations || [];

            function findAction(pattern) {
                const clip = clips.find(item => pattern.test(item.name));
                return clip ? mixer.clipAction(clip) : null;
            }

            target.userData.characterActions = {
                idle: findAction(/idle/i),
                walk: findAction(/walk|run/i),
                attack: findAction(/attack|bite|scream/i)
            };

            characterMixers.push({target, mixer});
            fallbackParts.forEach(part => { part.visible = false; });
            setCharacterAnimation(target, "idle");

            console.log("Loaded character:", type, clips.map(c => c.name));
        }).catch(error => {
            console.warn("Character loading failed; using fallback:", type, error);
        });
    }


    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0x160727);
    scene.fog = new THREE.Fog(0x160727, 35, 150);

    const camera = new THREE.PerspectiveCamera(
        70,
        container.clientWidth / container.clientHeight,
        0.1,
        300
    );

    // Automatic graphics quality based on device capabilities
    const deviceMemory = navigator.deviceMemory || 4;
    const cpuCores = navigator.hardwareConcurrency || 4;
    const isMobile =
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

    let graphicsQuality = "medium";

    if (isMobile) {
        graphicsQuality = deviceMemory <= 4 || cpuCores <= 4 ? "low" : "medium";
    } else if (deviceMemory >= 12 && cpuCores >= 8) {
        graphicsQuality = "ultra";
    } else if (deviceMemory >= 8 && cpuCores >= 6) {
        graphicsQuality = "high";
    } else if (deviceMemory <= 4 || cpuCores <= 4) {
        graphicsQuality = "low";
    }

    const pixelRatioCaps = {
        low: 0.85,
        medium: 1.0,
        high: 1.25,
        ultra: 1.5
    };

    const renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: "low-power"
    });
    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, pixelRatioCaps[graphicsQuality])
    );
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

    const windowMaterials = [
        new THREE.MeshBasicMaterial({ color: 0x00d9ff }),
        new THREE.MeshBasicMaterial({ color: 0xa855f7 }),
        new THREE.MeshBasicMaterial({ color: 0xffbb55 })
    ];

    const lampPoleMaterial = new THREE.MeshStandardMaterial({
        color: 0x303747,
        metalness: 0.6,
        roughness: 0.7
    });

    const lampGlowMaterial = new THREE.MeshBasicMaterial({
        color: 0x9eeeff
    });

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

        // Glowing windows facing the road
        const windowX = building.position.x - side * (width / 2 + 0.04);

        for (let y = 2.2; y < height - 1; y += 3.2) {
            for (const zOffset of [-depth * 0.22, depth * 0.22]) {
                const window = new THREE.Mesh(
                    new THREE.BoxGeometry(0.06, 0.85, 0.65),
                    windowMaterials[Math.floor(Math.random() * windowMaterials.length)]
                );

                window.position.set(
                    windowX,
                    y,
                    building.position.z + zOffset
                );

                scene.add(window);
            }
        }

        scene.add(building);
    }


    // Neon street lamps along both sides of the road
    for (let z = -120; z <= 120; z += 30) {
        for (const side of [-1, 1]) {
            const pole = new THREE.Mesh(
                new THREE.CylinderGeometry(0.09, 0.13, 5.5, 6),
                lampPoleMaterial
            );

            pole.position.set(side * 8.5, 2.75, z);
            scene.add(pole);

            const lamp = new THREE.Mesh(
                new THREE.SphereGeometry(0.24, 8, 6),
                lampGlowMaterial
            );

            lamp.position.set(side * 8.5, 5.55, z);
            scene.add(lamp);
        }
    }

    // Detailed 3D Soldier Character
    const player = new THREE.Group();

    // Lightweight procedural surface textures
    function makeBattleTexture(base, detail, pattern) {
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, 128, 128);

        for (let i = 0; i < 220; i++) {
            const x = Math.random() * 128;
            const y = Math.random() * 128;
            ctx.fillStyle = detail;
            ctx.globalAlpha = 0.12 + Math.random() * 0.24;
            if (pattern === "lines") {
                ctx.fillRect(x, y, 2 + Math.random() * 5, 1);
            } else {
                ctx.fillRect(x, y, 1 + Math.random() * 3, 1 + Math.random() * 3);
            }
        }
        ctx.globalAlpha = 1;
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(2, 2);
        return texture;
    }

    const armor = new THREE.MeshStandardMaterial({
        color: 0x263747, roughness: 0.8, metalness: 0.35
    });
    const darkArmor = new THREE.MeshStandardMaterial({
        color: 0x101923, roughness: 0.85
    });
    const metal = new THREE.MeshStandardMaterial({
        color: 0x687989, metalness: 0.65, roughness: 0.4
    });
    const cloth = new THREE.MeshStandardMaterial({
        color: 0x384b42, roughness: 1
    });
    const skin = new THREE.MeshStandardMaterial({
        color: 0xc58e70, roughness: 0.9
    });
    const neon = new THREE.MeshStandardMaterial({
        color: 0x00d9ff, emissive: 0x004455
    });

    const fabricTexture = makeBattleTexture("#384b42", "#a1ad83", "speckles");
    const armorTexture = makeBattleTexture("#263747", "#8fa5b8", "lines");
    const darkTexture = makeBattleTexture("#101923", "#637080", "speckles");
    const skinTexture = makeBattleTexture("#c58e70", "#f0c2a0", "speckles");

    cloth.map = fabricTexture;
    armor.map = armorTexture;
    darkArmor.map = darkTexture;
    skin.map = skinTexture;
    metal.roughness = 0.32;

    for (const material of [cloth, armor, darkArmor, skin, metal]) {
        material.needsUpdate = true;
    }

    function soldierPart(geometry, material, x, y, z, parent = player) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    }

    // Boots and legs
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.23, 0.9, 0);
    player.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.23, 0.9, 0);
    player.add(rightLeg);

    for (const leg of [leftLeg, rightLeg]) {
        soldierPart(
            new THREE.BoxGeometry(0.32, 0.62, 0.36),
            cloth, 0, -0.28, 0, leg
        );

        soldierPart(
            new THREE.BoxGeometry(0.34, 0.22, 0.43),
            darkArmor, 0, -0.68, -0.04, leg
        );

        soldierPart(
            new THREE.BoxGeometry(0.37, 0.16, 0.5),
            darkArmor, 0, -0.82, -0.09, leg
        );

        soldierPart(
            new THREE.BoxGeometry(0.35, 0.22, 0.38),
            armor, 0, -0.02, 0, leg
        );
    }

    // Waist and torso
    soldierPart(
        new THREE.BoxGeometry(0.85, 0.28, 0.48),
        darkArmor, 0, 0.91, 0
    );

    soldierPart(
        new THREE.BoxGeometry(0.92, 0.9, 0.5),
        cloth, 0, 1.39, 0
    );

    // Tactical armored vest
    soldierPart(
        new THREE.BoxGeometry(0.9, 0.72, 0.19),
        armor, 0, 1.42, -0.27
    );

    // Chest armor plates
    soldierPart(
        new THREE.BoxGeometry(0.34, 0.25, 0.07),
        metal, -0.22, 1.58, -0.38
    );

    soldierPart(
        new THREE.BoxGeometry(0.34, 0.25, 0.07),
        metal, 0.22, 1.58, -0.38
    );

    // Shoulder armor
    soldierPart(
        new THREE.SphereGeometry(0.27, 12, 10),
        armor, -0.57, 1.67, 0
    );

    soldierPart(
        new THREE.SphereGeometry(0.27, 12, 10),
        armor, 0.57, 1.67, 0
    );

    // Rounded soldier arms, joints and gloves
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.59, 1.62, 0);
    player.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.59, 1.62, 0);
    player.add(rightArm);

    for (const [arm, side] of [[leftArm, -1], [rightArm, 1]]) {
        // Rounded upper sleeve
        soldierPart(
            new THREE.CapsuleGeometry(0.135, 0.34, 5, 12),
            cloth, 0, -0.29, 0, arm
        );

        // Elbow joint and protective pad
        soldierPart(
            new THREE.SphereGeometry(0.125, 16, 12),
            armor, 0, -0.55, -0.015, arm
        );

        // Rounded forearm
        soldierPart(
            new THREE.CapsuleGeometry(0.105, 0.34, 5, 12),
            cloth, 0, -0.78, -0.035, arm
        );

        // Wrist cuff
        soldierPart(
            new THREE.SphereGeometry(0.087, 14, 10),
            darkArmor, 0, -1.00, -0.07, arm
        );

        // Gloved palm
        soldierPart(
            new THREE.SphereGeometry(0.105, 14, 12),
            darkArmor, 0, -1.105, -0.13, arm
        );

        // Rounded fingers
        for (let finger = 0; finger < 4; finger++) {
            soldierPart(
                new THREE.CapsuleGeometry(0.018, 0.055, 3, 8),
                darkArmor,
                (finger - 1.5) * 0.045,
                -1.18,
                -0.17,
                arm
            );
        }

        // Thumb
        soldierPart(
            new THREE.SphereGeometry(0.045, 10, 8),
            darkArmor, side * 0.085, -1.12, -0.12, arm
        );
    }

    // Neck and head
    soldierPart(
        new THREE.CylinderGeometry(0.13, 0.15, 0.2, 10),
        skin, 0, 1.92, 0
    );

    soldierPart(
        new THREE.SphereGeometry(0.28, 16, 12),
        skin, 0, 2.17, 0
    );

    // Helmet
    soldierPart(
        new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        darkArmor, 0, 2.27, 0
    );

    soldierPart(
        new THREE.BoxGeometry(0.62, 0.07, 0.47),
        armor, 0, 2.34, -0.03
    );

    // Helmet visor
    soldierPart(
        new THREE.BoxGeometry(0.38, 0.09, 0.035),
        neon, 0, 2.2, -0.265
    );

    // Backpack
    soldierPart(
        new THREE.BoxGeometry(0.48, 0.68, 0.24),
        darkArmor, 0, 1.42, 0.36
    );

    soldierPart(
        new THREE.BoxGeometry(0.5, 0.13, 0.27),
        armor, 0, 1.72, 0.38
    );

    // Armored belt pouches
    soldierPart(
        new THREE.BoxGeometry(0.2, 0.24, 0.18),
        darkArmor, -0.48, 0.96, -0.2
    );

    soldierPart(
        new THREE.BoxGeometry(0.2, 0.24, 0.18),
        darkArmor, 0.48, 0.96, -0.2
    );

    player.position.set(0, 0, 8);
    scene.add(player);


    // Extra tactical soldier equipment
    const chestStrap = soldierPart(
        new THREE.BoxGeometry(0.13, 0.82, 0.08),
        darkArmor, -0.25, 1.42, -0.39
    );
    chestStrap.rotation.z = -0.28;

    const secondStrap = soldierPart(
        new THREE.BoxGeometry(0.13, 0.82, 0.08),
        darkArmor, 0.25, 1.42, -0.39
    );
    secondStrap.rotation.z = 0.28;

    for (const side of [-1, 1]) {
        soldierPart(
            new THREE.BoxGeometry(0.38, 0.16, 0.42),
            darkArmor, side * 0.23, 0.27, -0.02, leftLeg
        );
        soldierPart(
            new THREE.BoxGeometry(0.19, 0.22, 0.2),
            darkArmor, side * 0.46, 1.12, -0.31
        );
    }

    soldierPart(
        new THREE.BoxGeometry(0.2, 0.3, 0.24),
        armor, -0.48, 1.55, 0.08
    );

        const playerFallbackParts = [...player.children];
    attachCharacterModel("soldier", player, playerFallbackParts, 2.45);

// Detailed zombie and boss characters
    const enemies = [];
    const hitEffects = [];

    function spawnHitEffect(target) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.2, 0.025, 5, 12),
            new THREE.MeshBasicMaterial({
                color: 0x00eaff,
                transparent: true,
                opacity: 0.95
            })
        );
        ring.position.set(target.position.x, 1.15, target.position.z);
        ring.rotation.x = Math.PI / 2;
        scene.add(ring);
        hitEffects.push({ mesh: ring, life: 16 });
    }

    const zombieSkin = new THREE.MeshStandardMaterial({
        color: 0x526b48,
        roughness: 1
    });

    const zombieDark = new THREE.MeshStandardMaterial({
        color: 0x202b25,
        roughness: 1
    });

    const zombieCloth = new THREE.MeshStandardMaterial({
        color: 0x343044,
        roughness: 1
    });

    const zombieGlow = new THREE.MeshStandardMaterial({
        color: 0xff2244,
        emissive: 0xaa001c,
        emissiveIntensity: 1.5
    });

    const bossArmor = new THREE.MeshStandardMaterial({
        color: 0x40105c,
        metalness: 0.55,
        roughness: 0.65,
        emissive: 0x210033
    });

    const zombieSkinTexture = makeBattleTexture("#526b48", "#b0a27a", "speckles");
    const zombieClothTexture = makeBattleTexture("#343044", "#8c788b", "lines");
    const bossTexture = makeBattleTexture("#40105c", "#bd70df", "lines");
    const zombieDarkTexture = makeBattleTexture("#202b25", "#69736b", "speckles");

    zombieSkin.map = zombieSkinTexture;
    zombieCloth.map = zombieClothTexture;
    zombieDark.map = zombieDarkTexture;
    bossArmor.map = bossTexture;

    for (const material of [zombieSkin, zombieCloth, zombieDark, bossArmor]) {
        material.needsUpdate = true;
    }

    function zombiePart(parent, geometry, material, x, y, z) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        parent.add(mesh);
        return mesh;
    }

    let currentWave = 1;

    function createZombie(isBoss = false) {
        const zombie = new THREE.Group();

        zombie.userData.health = isBoss
            ? Math.round(350 * (1 + (currentWave - 1) * 0.35))
            : Math.round(100 * (1 + (currentWave - 1) * 0.12));
        zombie.userData.maxHealth = zombie.userData.health;
        zombie.userData.isBoss = isBoss;
        zombie.userData.speed = isBoss
            ? Math.min(0.02, 0.014 + (currentWave - 1) * 0.0005)
            : Math.min(0.032, 0.018 + Math.random() * 0.012 + (currentWave - 1) * 0.0004);

        const bodyMaterial = isBoss ? bossArmor : zombieCloth;
        const skinMaterial = zombieSkin;

        zombie.userData.walkArms = [];
        zombie.userData.walkLegs = [];
        zombie.userData.walkPhase = Math.random() * Math.PI * 2;

        // Torso
        zombiePart(
            zombie,
            new THREE.BoxGeometry(0.9, 1.0, 0.48),
            bodyMaterial,
            0, 1.35, 0
        );

        // Chest and shoulder details
        zombiePart(
            zombie,
            new THREE.BoxGeometry(0.95, 0.25, 0.52),
            zombieDark,
            0, 1.65, -0.02
        );

        for (const side of [-1, 1]) {
            zombiePart(
                zombie,
                new THREE.SphereGeometry(0.25, 8, 8),
                bodyMaterial,
                side * 0.52, 1.65, 0
            );

            // Articulated zombie arms
            const armPivot = new THREE.Group();
            armPivot.position.set(side * 0.62, 1.55, 0);
            zombie.add(armPivot);
            zombie.userData.walkArms.push(armPivot);

            const arm = zombiePart(
                armPivot,
                new THREE.CylinderGeometry(0.13, 0.18, 0.85, 7),
                skinMaterial,
                0, -0.42, 0
            );
            arm.rotation.z = side * -0.16;

            zombiePart(
                armPivot,
                new THREE.SphereGeometry(0.16, 8, 8),
                zombieDark,
                0, -0.87, -0.02
            );

            // Articulated zombie legs
            const legPivot = new THREE.Group();
            legPivot.position.set(side * 0.23, 0.85, 0);
            zombie.add(legPivot);
            zombie.userData.walkLegs.push(legPivot);

            zombiePart(
                legPivot,
                new THREE.CylinderGeometry(0.16, 0.2, 0.8, 7),
                zombieCloth,
                0, -0.4, 0
            );

            zombiePart(
                legPivot,
                new THREE.BoxGeometry(0.3, 0.18, 0.42),
                zombieDark,
                0, -0.82, -0.08
            );

            // Glowing eyes
            zombiePart(
                zombie,
                new THREE.SphereGeometry(0.055, 6, 6),
                zombieGlow,
                side * 0.12, 2.12, -0.245
            );
        }

        // Head
        zombiePart(
            zombie,
            new THREE.SphereGeometry(0.3, 10, 8),
            skinMaterial,
            0, 2.08, 0
        );

        // Jaw
        zombiePart(
            zombie,
            new THREE.BoxGeometry(0.32, 0.13, 0.25),
            zombieDark,
            0, 1.91, -0.12
        );

        // Layered clothing details for every enemy
        zombiePart(
            zombie,
            new THREE.BoxGeometry(0.58, 0.16, 0.08),
            zombieDark, 0, 1.55, -0.27
        );

        for (const side of [-1, 1]) {
            zombiePart(
                zombie,
                new THREE.BoxGeometry(0.13, 0.34, 0.25),
                zombieDark, side * 0.64, 1.22, -0.02
            );
        }

        if (isBoss) {
            // Larger boss body
            zombie.scale.set(1.7, 1.7, 1.7);

            // Boss shoulder armor
            for (const side of [-1, 1]) {
                zombiePart(
                    zombie,
                    new THREE.SphereGeometry(0.34, 8, 8),
                    bossArmor,
                    side * 0.58, 1.68, 0
                );

                // Decorative horns
                const horn = zombiePart(
                    zombie,
                    new THREE.ConeGeometry(0.13, 0.48, 6),
                    bossArmor,
                    side * 0.24, 2.52, 0
                );
                horn.rotation.z = side * -0.35;
            }

            zombie.position.set(0, 0, -55);
        } else {
            const scale = 0.85 + Math.random() * 0.35;
            zombie.scale.set(scale, scale, scale);

            zombie.position.set(
                (Math.random() - 0.5) * 35,
                0,
                -15 - Math.random() * 35
            );
        }

        const zombieFallbackParts = [...zombie.children];
        scene.add(zombie);
        enemies.push(zombie);
        attachCharacterModel(isBoss ? "boss" : "zombie", zombie, zombieFallbackParts, 2.15);

        return zombie;
    }

    // Wave system
    const waveDisplay = document.getElementById("waveDisplay");
    const bossHealth = document.getElementById("bossHealth");
    const bossHealthFill = document.getElementById("bossHealthFill");
    const bossHealthText = document.getElementById("bossHealthText");
    // COMBAT UPGRADE - PLAYER HEALTH
    const healthDisplay = document.getElementById("healthDisplay");
    const maxPlayerHealth = 100;
    let playerHealth = maxPlayerHealth;
    let nextPlayerDamageAt = 0;
    let gameOver = false;

    const healthTrack = document.createElement("div");
    healthTrack.style.cssText =
        "width:160px;height:9px;background:#35151f;" +
        "border:1px solid #ff456b;border-radius:8px;" +
        "overflow:hidden;margin-top:5px;";

    const healthFill = document.createElement("div");
    healthFill.style.cssText =
        "width:100%;height:100%;background:#42ff9b;" +
        "transition:width .18s,background .18s;";
    healthTrack.appendChild(healthFill);

    if (healthDisplay) {
        healthDisplay.textContent = "HEALTH: 100";
        healthDisplay.insertAdjacentElement("afterend", healthTrack);
    }

    const damageOverlay = document.createElement("div");
    damageOverlay.style.cssText =
        "position:fixed;inset:0;z-index:9998;" +
        "pointer-events:none;background:transparent;" +
        "transition:background .12s;";
    document.body.appendChild(damageOverlay);

    const gameOverOverlay = document.createElement("div");
    gameOverOverlay.style.cssText =
        "position:fixed;inset:0;z-index:10000;" +
        "display:none;align-items:center;justify-content:center;" +
        "flex-direction:column;text-align:center;padding:24px;" +
        "background:rgba(5,0,12,.96);color:white;font-family:Arial;";

    const defeatTitle = document.createElement("h1");
    defeatTitle.textContent = "YOU WERE DEFEATED";
    defeatTitle.style.color = "#ff315a";

    const defeatMessage = document.createElement("p");
    defeatMessage.textContent = "Your health reached zero.";

    const restartButton = document.createElement("button");
    restartButton.textContent = "RESTART GAME";
    restartButton.style.cssText =
        "padding:14px 30px;background:#a90035;color:white;" +
        "border:1px solid #ff426d;border-radius:8px;font-size:16px;";

    restartButton.addEventListener("click", () => location.reload());

    gameOverOverlay.append(defeatTitle, defeatMessage, restartButton);
    document.body.appendChild(gameOverOverlay);

    function updatePlayerHealth() {
        if (healthDisplay) {
            healthDisplay.textContent = "HEALTH: " + playerHealth;
            healthDisplay.style.color =
                playerHealth <= 30 ? "#ff315a" : "#ffffff";
        }
        healthFill.style.width =
            (playerHealth / maxPlayerHealth * 100) + "%";
        healthFill.style.background =
            playerHealth <= 30 ? "#ff315a" : "#42ff9b";
    }

    function damagePlayer(amount) {
        if (gameOver) return;
        playerHealth = Math.max(0, playerHealth - amount);
        updatePlayerHealth();

        damageOverlay.style.background = "rgba(255,20,55,.28)";
        setTimeout(() => {
            damageOverlay.style.background = "transparent";
        }, 150);

        if (playerHealth <= 0) {
            gameOver = true;
            if (waveDisplay) waveDisplay.textContent = "YOU WERE DEFEATED";
            gameOverOverlay.style.display = "flex";
        }
    }

    updatePlayerHealth();
    let wavePhase = "zombies";
    let currentBoss = null;
    let nextWaveAt = 0;

    let zombiesRemainingToSpawn = 0;
    let nextZombieBatchAt = 0;
    const zombieBatchSize = 5;

    function spawnZombieBatch() {
        const batch = Math.min(zombieBatchSize, zombiesRemainingToSpawn);

        for (let i = 0; i < batch; i++) {
            createZombie(false);
        }

        zombiesRemainingToSpawn -= batch;
        nextZombieBatchAt = 0;
    }

    function spawnWave(wave) {
        const count = wave === 1 ? 15 :
                      wave === 2 ? 30 :
                      wave === 3 ? 40 :
                      40 + (wave - 3) * 10;

        zombiesRemainingToSpawn = count;
        spawnZombieBatch();

        waveDisplay.textContent =
            `WAVE ${wave} • ZOMBIES ${count}`;

        bossHealth.hidden = true;
    }

    spawnWave(currentWave);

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
        cameraPitch += (event.clientY - previousY) * 0.004;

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

    const cameraTargetPosition = new THREE.Vector3();

    // Game loop
    function animate() {
        if (gameOver) return;
        requestAnimationFrame(animate);
        const frameDelta = Math.min(animationClock.getDelta(), 0.05);
        for (let i = characterMixers.length - 1; i >= 0; i--) {
            const entry = characterMixers[i];
            if (!entry.target.parent) {
                entry.mixer.stopAllAction();
                characterMixers.splice(i, 1);
            } else {
                entry.mixer.update(frameDelta);
            }
        }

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
// Soldier walking animation
        const isMoving =
            keys.w || keys.a || keys.s || keys.d ||
            keys.arrowup || keys.arrowdown ||
            keys.arrowleft || keys.arrowright ||
            Math.abs(joystickX) > 0.08 ||
            Math.abs(joystickY) > 0.08;

        const walkCycle = performance.now() * 0.012;

        if (isMoving) {
            leftLeg.rotation.x = Math.sin(walkCycle) * 0.65;
            rightLeg.rotation.x = -Math.sin(walkCycle) * 0.65;
            leftArm.rotation.x = -Math.sin(walkCycle) * 0.4;
            rightArm.rotation.x = Math.sin(walkCycle) * 0.4;
        } else {
            leftLeg.rotation.x = 0;
            rightLeg.rotation.x = 0;
            leftArm.rotation.x = 0;
            rightArm.rotation.x = 0;
        }

                setCharacterAnimation(player, isMoving ? "walk" : "idle");

// Enemy chase system
        enemies.forEach((enemy, index) => {
            const zombieTime = performance.now() * 0.006;
            const zombiePhase = zombieTime + index * 1.7;

            // Subtle zombie movement animation
            enemy.position.y = Math.abs(Math.sin(zombiePhase)) * 0.045;
            enemy.rotation.z = Math.sin(zombiePhase * 0.7) * 0.035;
            const hitActive = enemy.userData.hitUntil &&
                performance.now() < enemy.userData.hitUntil;
            enemy.rotation.z = Math.sin(zombiePhase * 0.7) * 0.035 +
                (hitActive ? 0.18 : 0);
            const dx = player.position.x - enemy.position.x;
            const dz = player.position.z - enemy.position.z;
            const distanceToPlayer = Math.hypot(dx, dz);
            // Zombie and boss attacks
            const attackNow = performance.now();
            const attackRange = enemy.userData.isBoss ? 2.5 : 1.95;
            const isAttacking = distanceToPlayer <= attackRange;
            setCharacterAnimation(enemy, isAttacking ? "attack" : "walk");

            if (isAttacking && !gameOver &&
                attackNow >= nextPlayerDamageAt) {
                damagePlayer(enemy.userData.isBoss ? 18 : 8);
                nextPlayerDamageAt =
                    attackNow + (enemy.userData.isBoss ? 1200 : 850);
            }
if (distanceToPlayer > (enemy.userData.isBoss ? 2.35 : 1.8)) {
                enemy.position.x += (dx / distanceToPlayer) * enemy.userData.speed;
                enemy.position.z += (dz / distanceToPlayer) * enemy.userData.speed;
            }

            // Zombie walking animation
            const walkSwing = distanceToPlayer > 1.8
                ? Math.sin(performance.now() * 0.008 + enemy.userData.walkPhase)
                : 0;

            enemy.userData.walkLegs.forEach((leg, limbIndex) => {
                leg.rotation.x = walkSwing * (limbIndex === 0 ? 0.48 : -0.48);
            });

            enemy.userData.walkArms.forEach((arm, limbIndex) => {
                arm.rotation.x = walkSwing * (limbIndex === 0 ? -0.38 : 0.38);
            });

            // Strong forward attack pose, with a different boss stance
            if (isAttacking) {
                enemy.userData.walkArms.forEach((arm, limbIndex) => {
                    arm.rotation.x = enemy.userData.isBoss
                        ? -0.95 + limbIndex * 0.12
                        : -0.72 + limbIndex * 0.18;
                });
            }

            enemy.lookAt(
                player.position.x,
                enemy.position.y,
                player.position.z
            );
        });
        // Animate and dispose temporary impact effects
        for (let i = hitEffects.length - 1; i >= 0; i--) {
            const effect = hitEffects[i];
            effect.life--;
            const progress = 1 - effect.life / 16;
            effect.mesh.scale.setScalar(0.7 + progress * 1.8);
            effect.mesh.material.opacity = effect.life / 16;

            if (effect.life <= 0) {
                scene.remove(effect.mesh);
                effect.mesh.geometry.dispose();
                effect.mesh.material.dispose();
                hitEffects.splice(i, 1);
            }
        }

        const distance = 9;

        cameraTargetPosition.set(
            player.position.x + Math.sin(cameraYaw) * distance,
            player.position.y + 4 + cameraPitch * 5,
            player.position.z + Math.cos(cameraYaw) * distance
        );

        camera.position.lerp(cameraTargetPosition, 0.12);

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
                    enemy.userData.hitUntil = performance.now() + 180;
            spawnHitEffect(enemy);                    hit = true;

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
// Wave progression and boss health
        if (wavePhase === "zombies") {
            const zombiesLeft = enemies.length + zombiesRemainingToSpawn;

            waveDisplay.textContent =
                `WAVE ${currentWave} • ZOMBIES ${zombiesLeft}`;

            if (enemies.length === 0 && zombiesRemainingToSpawn > 0) {
                if (nextZombieBatchAt === 0) {
                    nextZombieBatchAt = performance.now() + 1500;
                }

                if (performance.now() >= nextZombieBatchAt) {
                    spawnZombieBatch();
                }
            }

            if (enemies.length === 0 && zombiesRemainingToSpawn === 0) {
                wavePhase = "boss";
                currentBoss = createZombie(true);
                bossHealth.hidden = false;
                waveDisplay.textContent = `WAVE ${currentWave} • BOSS`;
            }
        }

        if (wavePhase === "boss") {
            if (currentBoss && enemies.includes(currentBoss)) {
                const health = Math.max(0, currentBoss.userData.health);
                const maxHealth = currentBoss.userData.maxHealth;

                bossHealthFill.style.width =
                    `${Math.max(0, health / maxHealth * 100)}%`;

                bossHealthText.textContent =
                    `${health} / ${maxHealth}`;
            } else {
                bossHealth.hidden = true;
                wavePhase = "break";
                nextWaveAt = performance.now() + 5000;
                waveDisplay.textContent = `WAVE ${currentWave} CLEARED`;
            }
        }

        if (wavePhase === "break") {
            const secondsLeft = Math.max(
                0,
                Math.ceil((nextWaveAt - performance.now()) / 1000)
            );

            waveDisplay.textContent =
                `WAVE ${currentWave} CLEARED • NEXT IN ${secondsLeft}`;

            if (performance.now() >= nextWaveAt) {
                currentWave++;
                currentBoss = null;
                wavePhase = "zombies";
                spawnWave(currentWave);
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
        if (gameOver) return;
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
    };
}
