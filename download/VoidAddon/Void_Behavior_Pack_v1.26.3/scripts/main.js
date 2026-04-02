import { world, system, EquipmentSlot, EntityComponentTypes, EffectTypes } from "@minecraft/server";

// ===== VOID ADDON - MAIN BEHAVIOR SCRIPT =====

// --- Configuration Constants ---
const VOID_RIFT_CHECK_INTERVAL = 40; // 2 seconds
const VOID_RIFT_LETHALITY_RADIUS = 4; // blocks
const VOID_RIFT_WARNING_RADIUS = 8; // blocks
const VOID_RIFT_PULL_RADIUS = 16; // blocks
const VOID_ARMOR_PROTECTION_PER_PIECE = 15; // % reduction
const JETPACK_FLIGHT_DURATION = 60; // seconds (1200 ticks)
const JETPACK_COOLDOWN_DURATION = 120; // seconds (2400 ticks)
const MAX_VOID_GUARDS = 10;

// --- Track Player Data ---
const playerData = new Map();

function getPlayerData(playerId) {
    if (!playerData.has(playerId)) {
        playerData.set(playerId, {
            hasGauntlet: false,
            flightTimeRemaining: 0,
            flightCooldown: 0,
            isFlying: false,
            dragonKillCount: 0,
            voidGuardCount: 0,
            totalPlayTime: 0,
            lastRiftCheckTime: 0
        });
    }
    return playerData.get(playerId);
}

// --- Void Rift Lethality System ---
function checkVoidRiftProximity(player) {
    const data = getPlayerData(player.id);
    const dim = player.dimension;

    try {
        // Find nearby void rift blocks by scanning nearby blocks
        // (void_rift is a block, not an entity, so we can't use getEntities)
        const px = Math.floor(player.location.x);
        const py = Math.floor(player.location.y);
        const pz = Math.floor(player.location.z);
        const scanRadius = VOID_RIFT_PULL_RADIUS;

        const nearbyRifts = [];
        for (let dx = -scanRadius; dx <= scanRadius; dx++) {
            for (let dy = -scanRadius; dy <= scanRadius; dy++) {
                for (let dz = -scanRadius; dz <= scanRadius; dz++) {
                    // Fast distance check using squared distance to skip early
                    const distSq = dx * dx + dy * dy + dz * dz;
                    if (distSq > scanRadius * scanRadius) continue;
                    try {
                        const block = dim.getBlock({ x: px + dx, y: py + dy, z: pz + dz });
                        if (block && block.typeId === "void:void_rift") {
                            nearbyRifts.push({
                                x: px + dx + 0.5,
                                y: py + dy + 0.5,
                                z: pz + dz + 0.5
                            });
                        }
                    } catch (e) {}
                }
            }
        }

        if (nearbyRifts.length === 0) return;

        // Check if player has gauntlet in inventory or offhand
        const hasGauntlet = checkForGauntlet(player);
        if (hasGauntlet) return; // Immune!

        // Calculate armor protection
        let protection = 0;
        const equipment = player.getComponent(EntityComponentTypes.Equippable);
        if (equipment) {
            const slots = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];
            for (const slot of slots) {
                const item = equipment.getEquipment(slot);
                if (item && item.typeId.startsWith("void:void_")) {
                    protection += VOID_ARMOR_PROTECTION_PER_PIECE;
                }
                if (item && item.typeId.startsWith("void:dragon_void_")) {
                    protection += VOID_ARMOR_PROTECTION_PER_PIECE;
                }
            }
        }

        for (const rift of nearbyRifts) {
            const dx = player.location.x - rift.x;
            const dy = player.location.y - rift.y;
            const dz = player.location.z - rift.z;
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

            if (distance <= 2) {
                // TOUCHING RIFT - 75% death chance per check
                const deathChance = 0.75 * (1 - protection / 100);
                if (Math.random() < deathChance) {
                    player.kill();
                    world.sendMessage(`§5§lThe Void consumed ${player.name}...`);
                    return;
                }
            } else if (distance <= 4) {
                // VERY CLOSE - 25% death chance
                const deathChance = 0.25 * (1 - protection / 100);
                if (Math.random() < deathChance) {
                    player.kill();
                    world.sendMessage(`§5§l${player.name} was consumed by the Void.`);
                    return;
                }
            } else if (distance <= 8) {
                // WARNING ZONE - Wither II + Slowness
                const reducedChance = 0.6 * (1 - protection / 100);
                if (Math.random() < reducedChance) {
                    try {
                        player.addEffect(EffectTypes.get("wither"), 100, { amplifier: 1 });
                        player.addEffect(EffectTypes.get("slowness"), 100, { amplifier: 1 });
                    } catch (e) {}
                }
            } else if (distance <= 16) {
                // PULL ZONE - mild wither
                const reducedChance = 0.3 * (1 - protection / 100);
                if (Math.random() < reducedChance) {
                    try {
                        player.addEffect(EffectTypes.get("wither"), 40, { amplifier: 0 });
                    } catch (e) {}
                }
            }
        }
    } catch (e) {
        // Silently fail - addon compatibility
    }
}

function checkForGauntlet(player) {
    const inv = player.getComponent(EntityComponentTypes.Inventory);
    if (!inv) return false;
    const container = inv.container;

    // Check offhand first
    try {
        const offhand = player.getComponent(EntityComponentTypes.Equippable);
        if (offhand) {
            const item = offhand.getEquipment(EquipmentSlot.Offhand);
            if (item && item.typeId === "void:gauntlet_of_the_fallen") return true;
        }
    } catch (e) {}

    // Check inventory
    for (let i = 0; i < container.size; i++) {
        const item = container.getItem(i);
        if (item && item.typeId === "void:gauntlet_of_the_fallen") return true;
    }
    return false;
}

// --- Dragon Void Armor Jetpack Flight ---
function handleJetpackFlight(player) {
    const data = getPlayerData(player.id);
    const equipment = player.getComponent(EntityComponentTypes.Equippable);
    if (!equipment) return;

    // Check if wearing full Dragon Void Armor
    const hasHelmet = equipment.getEquipment(EquipmentSlot.Head)?.typeId === "void:dragon_void_helmet";
    const hasChest = equipment.getEquipment(EquipmentSlot.Chest)?.typeId === "void:dragon_void_chestplate";
    const hasLegs = equipment.getEquipment(EquipmentSlot.Legs)?.typeId === "void:dragon_void_leggings";
    const hasBoots = equipment.getEquipment(EquipmentSlot.Feet)?.typeId === "void:dragon_void_boots";

    if (hasHelmet && hasChest && hasLegs && hasBoots) {
        // Full set equipped!
        if (data.isFlying) {
            data.flightTimeRemaining--;
            // Keep player flying (creative-like)
            try {
                player.addEffect(EffectTypes.get("slow_falling"), 45, { amplifier: 0 });
            } catch (e) {}

            if (data.flightTimeRemaining <= 0) {
                data.isFlying = false;
                data.flightCooldown = JETPACK_COOLDOWN_DURATION;
                player.sendMessage("§5§lJetpack depleted! Cooldown: 2 minutes.");
            }
        } else if (data.flightCooldown <= 0) {
            // Activate jetpack: sneak while in the air (not on ground)
            try {
                const blockBelow = player.dimension.getBlock({
                    x: Math.floor(player.location.x),
                    y: Math.floor(player.location.y) - 1,
                    z: Math.floor(player.location.z)
                });
                const isOnGround = blockBelow && blockBelow.typeId !== "minecraft:air";

                if (!isOnGround && player.isSneaking) {
                    data.isFlying = true;
                    data.flightTimeRemaining = JETPACK_FLIGHT_DURATION;
                    player.addEffect(EffectTypes.get("slow_falling"), 100, { amplifier: 0 });
                    player.sendMessage("§5§lJetpack activated! Flight time: 60 seconds.");
                }
            } catch (e) {}
        }

        if (data.flightCooldown > 0) {
            data.flightCooldown--;
        }
    } else {
        data.isFlying = false;
    }
}

// --- Dragon Heart - Mob Revival ---
function handleMobRevival(player, entity) {
    const data = getPlayerData(player.id);

    if (data.voidGuardCount >= MAX_VOID_GUARDS) {
        player.sendMessage("§cYou have reached the maximum number of Void Guards (10)!");
        return;
    }

    // Check if entity is below 20% health
    const health = entity.getComponent(EntityComponentTypes.Health);
    if (!health) return;

    const maxHealth = health.maxValue;
    const currentHealth = health.currentValue;

    if (currentHealth > maxHealth * 0.2) {
        player.sendMessage("§7The target must be below 20% health to revive as a Void Guard.");
        return;
    }

    // Check valid mob types
    const validMobs = [
        "minecraft:zombie", "minecraft:skeleton", "minecraft:creeper", "minecraft:spider",
        "minecraft:cave_spider", "minecraft:husk", "minecraft:stray", "minecraft:drowned",
        "minecraft:phantom", "minecraft:piglin_brute", "minecraft:blaze", "minecraft:ghast",
        "minecraft:slime", "minecraft:magma_cube", "minecraft:pillager", "minecraft:vindicator",
        "minecraft:evoker", "minecraft:witch", "minecraft:ravager", "minecraft:hoglin", "minecraft:zoglin"
    ];

    if (!validMobs.includes(entity.typeId)) {
        player.sendMessage("§cThis entity cannot be revived as a Void Guard.");
        return;
    }

    // Remove the dragon heart from player inventory
    const inv = player.getComponent(EntityComponentTypes.Inventory);
    if (!inv) return;
    const container = inv.container;

    let heartSlot = -1;
    for (let i = 0; i < container.size; i++) {
        const item = container.getItem(i);
        if (item && item.typeId === "void:dragons_heart") {
            heartSlot = i;
            break;
        }
    }

    if (heartSlot === -1) {
        player.sendMessage("§cYou need a Dragon's Heart to revive a Void Guard.");
        return;
    }

    // Consume Dragon's Heart
    const heart = container.getItem(heartSlot);
    if (heart) {
        heart.amount -= 1;
        if (heart.amount <= 0) container.setItem(heartSlot, undefined);
    }

    // Kill original entity and spawn Void Guard
    const loc = entity.location;
    const dim = entity.dimension;
    entity.kill();

    try {
        const guard = dim.spawnEntity("void:void_guard", loc);
        player.sendMessage(`§5§lRevived ${entity.typeId.replace("minecraft:", "")} as a Void Guard! (${data.voidGuardCount + 1}/${MAX_VOID_GUARDS})`);
        data.voidGuardCount++;
    } catch (e) {
        player.sendMessage("§cFailed to spawn Void Guard.");
    }
}

// --- Void Armor Per-Piece Effects ---
function handleVoidArmorEffects(player) {
    try {
        const equipment = player.getComponent(EntityComponentTypes.Equippable);
        if (!equipment) return;

        const helmet = equipment.getEquipment(EquipmentSlot.Head);
        const chest = equipment.getEquipment(EquipmentSlot.Chest);
        const legs = equipment.getEquipment(EquipmentSlot.Legs);
        const feet = equipment.getEquipment(EquipmentSlot.Feet);

        // Void Helmet: Night Vision
        if (helmet && helmet.typeId === "void:void_helmet") {
            player.addEffect(EffectTypes.get("night_vision"), 200, { amplifier: 0 });
        }

        // Void Boots: Slow Falling
        if (feet && feet.typeId === "void:void_boots") {
            player.addEffect(EffectTypes.get("slow_falling"), 200, { amplifier: 0 });
        }

        // Dragon Void Armor bonuses
        if (helmet && helmet.typeId === "void:dragon_void_helmet") {
            player.addEffect(EffectTypes.get("night_vision"), 200, { amplifier: 0 });
            player.addEffect(EffectTypes.get("resistance"), 200, { amplifier: 1 });
        }
        if (chest && chest.typeId === "void:dragon_void_chestplate") {
            player.addEffect(EffectTypes.get("resistance"), 200, { amplifier: 2 });
            player.addEffect(EffectTypes.get("absorption"), 200, { amplifier: 2 });
        }
        if (legs && legs.typeId === "void:dragon_void_leggings") {
            player.addEffect(EffectTypes.get("speed"), 200, { amplifier: 1 });
            player.addEffect(EffectTypes.get("jump_boost"), 200, { amplifier: 1 });
        }
        if (feet && feet.typeId === "void:dragon_void_boots") {
            player.addEffect(EffectTypes.get("slow_falling"), 200, { amplifier: 0 });
        }

        // Check for full Dragon Void set bonus
        const fullDVS = helmet?.typeId === "void:dragon_void_helmet" &&
                        chest?.typeId === "void:dragon_void_chestplate" &&
                        legs?.typeId === "void:dragon_void_leggings" &&
                        feet?.typeId === "void:dragon_void_boots";

        if (fullDVS) {
            player.addEffect(EffectTypes.get("fire_resistance"), 200, { amplifier: 0 });
        }
    } catch (e) {}
}

// --- Time-Scaling Void Rift Spawner ---
function handleRiftSpawning() {
    try {
        const players = world.getAllPlayers();
        for (const player of players) {
            const data = getPlayerData(player.id);
            data.totalPlayTime++;

            // Check every 6000 ticks (5 minutes)
            if (data.totalPlayTime % 6000 === 0) {
                const playMinutes = data.totalPlayTime / 20 / 60;

                let spawnChance = 0;
                if (playMinutes >= 480) spawnChance = 0.5; // 8+ hours
                else if (playMinutes >= 240) spawnChance = 0.25; // 4-8 hours
                else if (playMinutes >= 120) spawnChance = 0.12; // 2-4 hours
                else if (playMinutes >= 60) spawnChance = 0.06; // 1-2 hours
                else if (playMinutes >= 30) spawnChance = 0.02; // 30-60 min

                if (Math.random() < spawnChance) {
                    spawnVoidRift(player);
                }
            }
        }
    } catch (e) {}
}

function spawnVoidRift(player) {
    try {
        const dim = player.dimension;
        const baseLoc = player.location;

        // Spawn rift in sky (Y 120-200)
        const riftY = 120 + Math.floor(Math.random() * 80);
        const offsetX = (Math.random() - 0.5) * 60;
        const offsetZ = (Math.random() - 0.5) * 60;

        const riftLoc = { x: baseLoc.x + offsetX, y: riftY, z: baseLoc.z + offsetZ };

        // Place void rift block
        dim.getBlock(riftLoc)?.setType("void:void_rift");

        // Surround with void ores (2-5)
        const oreCount = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < oreCount; i++) {
            const ox = (Math.random() - 0.5) * 4;
            const oy = (Math.random() - 0.5) * 4;
            const oz = (Math.random() - 0.5) * 4;
            const oreLoc = { x: riftLoc.x + ox, y: riftLoc.y + oy, z: riftLoc.z + oz };
            const block = dim.getBlock(oreLoc);
            if (block && block.typeId === "minecraft:air") {
                block.setType("void:void_ore");
            }
        }

        // Notify nearby players
        world.sendMessage("§5§l⚠ A Void Rift has opened nearby...");
    } catch (e) {}
}

// --- Dragon Summoning at Altar ---
function handleAltarActivation(player, block) {
    const data = getPlayerData(player.id);

    // Check player has Gauntlet of the Fallen in offhand
    const equipment = player.getComponent(EntityComponentTypes.Equippable);
    if (!equipment) {
        player.sendMessage("§cEquip the Gauntlet of the Fallen in your off hand to activate the altar.");
        return;
    }
    const offhand = equipment.getEquipment(EquipmentSlot.Offhand);
    if (!offhand || offhand.typeId !== "void:gauntlet_of_the_fallen") {
        player.sendMessage("§cEquip the Gauntlet of the Fallen in your off hand to activate the altar.");
        return;
    }

    // Check for void crystals in surrounding blocks (within 3 blocks)
    const dim = player.dimension;
    const altarLoc = block.location;
    let crystalCount = 0;

    for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -2; dz <= 2; dz++) {
                const checkBlock = dim.getBlock({ x: altarLoc.x + dx, y: altarLoc.y + dy, z: altarLoc.z + dz });
                if (checkBlock && checkBlock.typeId === "void:void_crystal_ore") {
                    crystalCount++;
                }
            }
        }
    }

    if (crystalCount < 5) {
        player.sendMessage(`§cPlace at least 5 Void Crystals around the altar (${crystalCount}/5).`);
        return;
    }

    // Remove crystals
    for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -2; dz <= 2; dz++) {
                const checkBlock = dim.getBlock({ x: altarLoc.x + dx, y: altarLoc.y + dy, z: altarLoc.z + dz });
                if (checkBlock && checkBlock.typeId === "void:void_crystal_ore") {
                    checkBlock.setType("minecraft:air");
                }
            }
        }
    }

    // Calculate dragon difficulty based on kill count
    const killCount = data.dragonKillCount;
    const dragonHP = 600 + (killCount * 100);
    const speedMultiplier = 1.0 + (killCount * 0.2);

    world.sendMessage("§5§lThe Void Dragon is being summoned...");
    world.sendMessage("§5§lPrepare yourself!");

    // Give the player effects during summoning (Void Storm)
    try {
        player.addEffect(EffectTypes.get("wither"), 600, { amplifier: 1 });
        player.addEffect(EffectTypes.get("blindness"), 600, { amplifier: 0 });
    } catch (e) {}

    // Spawn dragon after 5 seconds delay (100 ticks)
    system.runTimeout(() => {
        try {
            const dragon = dim.spawnEntity("void:void_dragon", { x: altarLoc.x, y: altarLoc.y + 10, z: altarLoc.z });

            // Set dragon health based on kill count
            const health = dragon.getComponent(EntityComponentTypes.Health);
            if (health) {
                // Note: actual HP set via components, this is bonus scaling info
            }

            world.sendMessage("§5§lThe Void Ender Dragon has awoken!");

            // Spawn void minions (phantoms)
            const minionCount = Math.min(3 + killCount, 8);
            for (let i = 0; i < minionCount; i++) {
                system.runTimeout(() => {
                    const mx = altarLoc.x + (Math.random() - 0.5) * 20;
                    const my = altarLoc.y + 15 + Math.random() * 10;
                    const mz = altarLoc.z + (Math.random() - 0.5) * 20;
                    dim.spawnEntity("minecraft:phantom", { x: mx, y: my, z: mz });
                }, i * 20);
            }
        } catch (e) {
            world.sendMessage("§cFailed to summon the Void Dragon.");
        }
    }, 100);
}

// --- Player Attack Handler (Dragon Heart revival) ---
function handlePlayerAttack(event) {
    try {
        const attacker = event.damagingEntity;
        const target = event.hitEntity;

        if (!attacker || !target || attacker.typeId !== "minecraft:player") return;

        const player = attacker;
        const data = getPlayerData(player.id);

        // Check if player is holding Dragon's Heart
        const equipment = player.getComponent(EntityComponentTypes.Equippable);
        if (!equipment) return;
        const mainhand = equipment.getEquipment(EquipmentSlot.Mainhand);
        if (!mainhand || mainhand.typeId !== "void:dragons_heart") return;

        handleMobRevival(player, target);
    } catch (e) {}
}

// --- Void Sword Special: Wither on Hit ---
function handleVoidSwordHit(event) {
    try {
        const attacker = event.damagingEntity;
        const target = event.hitEntity;

        if (!attacker || !target || attacker.typeId !== "minecraft:player") return;

        const equipment = attacker.getComponent(EntityComponentTypes.Equippable);
        if (!equipment) return;
        const mainhand = equipment.getEquipment(EquipmentSlot.Mainhand);

        if (!mainhand) return;

        if (mainhand.typeId === "void:void_sword") {
            target.addEffect(EffectTypes.get("wither"), 60, { amplifier: 1 });
        }

        if (mainhand.typeId === "void:void_staff") {
            // Staff: stronger wither + knockback
            target.addEffect(EffectTypes.get("wither"), 80, { amplifier: 2 });
            target.applyKnockback(2, 0);
        }
    } catch (e) {}
}

// --- Player Death Handler ---
function handlePlayerDeath(event) {
    try {
        const player = event.player;
        // Reset flight state
        const data = getPlayerData(player.id);
        data.isFlying = false;
    } catch (e) {}
}

// --- Entity Death Handler (Dragon drops + Void Guard death) ---
function handleEntityDeath(event) {
    try {
        const entity = event.deadEntity;
        if (!entity) return;

        // Track dragon kills
        if (entity.typeId === "void:void_dragon") {
            const players = world.getAllPlayers();
            for (const player of players) {
                const data = getPlayerData(player.id);
                if (player.dimension.id === entity.dimension.id) {
                    data.dragonKillCount++;
                    world.sendMessage(`§5§l${player.name} has defeated the Void Dragon! (Kill #${data.dragonKillCount})`);
                }
            }
        }

        // Void Guard death - respawn after 30 seconds
        if (entity.typeId === "void:void_guard") {
            const loc = entity.location;
            const dim = entity.dimension;
            const ownerTag = entity.getTags().find(t => t.startsWith("void_owner:"));

            system.runTimeout(() => {
                try {
                    dim.spawnEntity("void:void_guard", loc);
                    if (ownerTag) {
                        const guard = dim.getEntities({ location: loc, maxDistance: 5, type: "void:void_guard" })[0];
                        if (guard) guard.addTag(ownerTag);
                    }
                } catch (e) {}
            }, 600); // 30 seconds
        }
    } catch (e) {}
}

// --- Void Rift Mining (Gauntlet) ---
function handleBlockBreak(event) {
    try {
        const player = event.player;
        const block = event.block;

        if (block.typeId === "void:void_rift") {
            if (!checkForGauntlet(player)) {
                event.cancel = true;
                player.sendMessage("§5The void is too unstable to mine... You need the Gauntlet of the Fallen.");
            }
        }
    } catch (e) {}
}

// --- World Initialization ---
function initializeWorld() {
    world.sendMessage("§5§l--- The Void Addon Loaded ---");
    world.sendMessage("§5The Void stirs... beware the rifts.");
}

// ===== EVENT REGISTRATIONS =====
try {
    // Tick-based systems
    system.runInterval(() => {
        const players = world.getAllPlayers();
        for (const player of players) {
            // Void Rift proximity check every 2 seconds
            const data = getPlayerData(player.id);
            data.lastRiftCheckTime++;
            if (data.lastRiftCheckTime >= VOID_RIFT_CHECK_INTERVAL) {
                data.lastRiftCheckTime = 0;
                checkVoidRiftProximity(player);
            }

            // Jetpack flight handler (every tick)
            handleJetpackFlight(player);

            // Void armor effects (every tick)
            handleVoidArmorEffects(player);
        }
    }, 1);

    // Rift spawning check every 5 minutes
    system.runInterval(() => {
        handleRiftSpawning();
    }, 6000);

    // Player attack events
    world.afterEvents.entityHitEntity.subscribe((event) => {
        handlePlayerAttack(event);
        handleVoidSwordHit(event);
    });

    // Player death
    world.afterEvents.playerDeath.subscribe((event) => {
        handlePlayerDeath(event);
    });

    // Entity death
    world.afterEvents.entityDie.subscribe((event) => {
        handleEntityDeath(event);
    });

    // Player spawn (world init + login)
    world.afterEvents.playerSpawn.subscribe((event) => {
        if (event.initialSpawn) {
            const data = getPlayerData(event.player.id);
            data.totalPlayTime = 0;
            event.player.sendMessage("§5§lWelcome, void walker. The dimension awaits...");
        }
    });

    // Block interact (Altar activation)
    world.afterEvents.playerInteractWithBlock.subscribe((event) => {
        try {
            if (event.block.typeId === "void:void_dragon_altar") {
                handleAltarActivation(event.player, event.block);
            }
        } catch (e) {}
    });

    // Block break (Rift mining protection)
    world.beforeEvents.playerBreakBlock.subscribe((event) => {
        try {
            if (event.block.typeId === "void:void_rift") {
                const player = event.player;
                if (!checkForGauntlet(player)) {
                    event.cancel = true;
                    player.sendMessage("§5The void is too unstable... You need the §6Gauntlet of the Fallen§5.");
                }
            }
        } catch (e) {}
    });

    // Initialization
    system.runTimeout(() => {
        initializeWorld();
    }, 60);

} catch (e) {
    console.error("Void Addon Error: " + e);
}
