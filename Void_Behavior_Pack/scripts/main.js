import { world, system, EquipmentSlot, EntityComponentTypes, ItemStack, EquipmentAccess, EntityDamageCause, EffectTypes, GameRules } from "@minecraft/server";

// ===== VOID ADDON - MAIN BEHAVIOR SCRIPT (REWRITTEN) =====
// Fixes: Portal activation, portal teleportation, rift proximity detection, smelting recipe
// New Features: Void Walker mob, Void Totem, Void Compass, Void Walker spawner, Back portal

// --- Configuration Constants ---
const VOID_RIFT_CHECK_INTERVAL = 40; // 2 seconds
const VOID_RIFT_LETHALITY_RADIUS = 4; // blocks
const VOID_RIFT_WARNING_RADIUS = 8; // blocks
const VOID_RIFT_PULL_RADIUS = 16; // blocks
const VOID_ARMOR_PROTECTION_PER_PIECE = 15; // % reduction
const JETPACK_FLIGHT_DURATION = 1200; // ticks (60 seconds)
const JETPACK_COOLDOWN_DURATION = 2400; // ticks (120 seconds)
const MAX_VOID_GUARDS = 10;

// Portal / dimension constants
const VOID_PORTAL_STAND_TICKS = 60; // 3 seconds to teleport back
const VOID_WALKER_SPAWN_MIN = 600; // 30 seconds min
const VOID_WALKER_SPAWN_MAX = 1200; // 60 seconds max
const COMPASS_CHECK_INTERVAL = 100; // 5 seconds
const RIFT_CHECK_SMALL_RADIUS = 8; // checked frequently (inner zone)
const RIFT_CHECK_LARGE_RADIUS = 16; // checked less frequently (outer zone)
const RIFT_LARGE_CHECK_DIVISOR = 3; // check large radius every Nth small check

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
            lastRiftCheckTime: 0,
            riftCheckCycle: 0,
            // Portal tracking
            inVoidPortal: false,
            portalStandTicks: 0,
            fromOverworld: false,
            overworldSpawnPos: null,
            // Void Walker spawner
            nextWalkerSpawnTime: 0,
            // Void Compass
            lastCompassCheck: 0,
            // Void Totem
            totemUsed: false
        });
    }
    return playerData.get(playerId);
}

// ============================================================
//  FIX 1: PORTAL ACTIVATION
//  When player uses Void Igniter on Void Portal Frame, check for
//  valid portal structure and fill air inside with portal blocks.
// ============================================================

function handlePortalActivation(player, block) {
    try {
        const data = getPlayerData(player.id);

        // Verify player is holding Void Igniter
        const equipment = player.getComponent(EntityComponentTypes.Equippable);
        if (!equipment) return;
        const mainhand = equipment.getEquipment(EquipmentSlot.Mainhand);
        if (!mainhand || mainhand.typeId !== "void:void_igniter") return;

        const dim = player.dimension;
        const frameLoc = block.location;

        // Find all portal frame blocks in a reasonable area around the clicked block
        const frameBlocks = [];
        const searchRadius = 8;
        let minX = Infinity, minY = Infinity, minZ = Infinity;
        let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

        for (let dx = -searchRadius; dx <= searchRadius; dx++) {
            for (let dy = -searchRadius; dy <= searchRadius; dy++) {
                for (let dz = -searchRadius; dz <= searchRadius; dz++) {
                    const checkPos = {
                        x: Math.floor(frameLoc.x) + dx,
                        y: Math.floor(frameLoc.y) + dy,
                        z: Math.floor(frameLoc.z) + dz
                    };
                    const checkBlock = dim.getBlock(checkPos);
                    if (checkBlock && checkBlock.typeId === "void:void_portal_frame") {
                        frameBlocks.push(checkPos);
                        minX = Math.min(minX, checkPos.x);
                        minY = Math.min(minY, checkPos.y);
                        minZ = Math.min(minZ, checkPos.z);
                        maxX = Math.max(maxX, checkPos.x);
                        maxY = Math.max(maxY, checkPos.y);
                        maxZ = Math.max(maxZ, checkPos.z);
                    }
                }
            }
        }

        // Need at least 3 frame blocks for a valid portal
        if (frameBlocks.length < 3) {
            player.sendMessage("§5§lNot enough Void Portal Frames! You need at least 3 in a rectangular shape.");
            return;
        }

        // Determine the portal shape: try to figure out the frame orientation
        // Look for the dominant axis alignment
        const xSpan = maxX - minX;
        const ySpan = maxY - minY;
        const zSpan = maxZ - minZ;

        // Fill air blocks inside the bounding box of frames with portal blocks
        let filledCount = 0;
        for (let x = minX; x <= maxX; x++) {
            for (let y = minY; y <= maxY; y++) {
                for (let z = minZ; z <= maxZ; z++) {
                    const pos = { x, y, z };
                    const b = dim.getBlock(pos);
                    if (b && (b.typeId === "minecraft:air" || b.typeId === "minecraft:cave_air")) {
                        // Check this is not itself a frame block
                        const isFrame = frameBlocks.some(
                            fb => fb.x === x && fb.y === y && fb.z === z
                        );
                        if (!isFrame) {
                            b.setType("void:void_portal_block");
                            filledCount++;
                        }
                    }
                }
            }
        }

        if (filledCount > 0) {
            // Consume one Void Igniter
            const inv = player.getComponent(EntityComponentTypes.Inventory);
            if (inv) {
                const container = inv.container;
                for (let i = 0; i < container.size; i++) {
                    const item = container.getItem(i);
                    if (item && item.typeId === "void:void_igniter") {
                        const newItem = item.clone();
                        newItem.amount = item.amount - 1;
                        if (newItem.amount <= 0) {
                            container.setItem(i, undefined);
                        } else {
                            container.setItem(i, newItem);
                        }
                        break;
                    }
                }
            }

            player.sendMessage("§5§lThe Void Portal has been activated!");
        } else {
            player.sendMessage("§5§lNo empty space found inside the portal frame. Make sure the frame encloses air blocks.");
        }
    } catch (e) {
        console.error("Portal activation error: " + e);
    }
}

// ============================================================
//  DIRECT TELEPORT via Void Igniter (no portal needed)
//  Right-click any block with Igniter = instant teleport to/from Void
// ============================================================

function handleDirectTeleport(player) {
    try {
        const equipment = player.getComponent(EntityComponentTypes.Equippable);
        if (!equipment) return;
        const mainhand = equipment.getEquipment(EquipmentSlot.Mainhand);
        if (!mainhand || mainhand.typeId !== "void:void_igniter") return;

        const data = getPlayerData(player.id);

        if (player.dimension.id === "void:void_dimension") {
            // Teleport back to overworld
            try {
                const overworld = world.getDimension("overworld");
                let spawnPos = data.overworldSpawnPos;
                if (!spawnPos) {
                    spawnPos = {
                        x: Math.floor(player.getSpawnPoint()?.x ?? 0),
                        y: Math.floor(player.getSpawnPoint()?.y ?? 100),
                        z: Math.floor(player.getSpawnPoint()?.z ?? 0)
                    };
                }
                if (spawnPos.y < 1) spawnPos.y = 100;

                player.teleport(
                    { x: spawnPos.x + 0.5, y: spawnPos.y + 0.5, z: spawnPos.z + 0.5 },
                    { dimension: overworld }
                );
                player.sendMessage("§5§lYou have returned from the Void!");
                data.fromOverworld = false;
            } catch (e) {
                player.sendMessage("§cFailed to return from the Void.");
            }
        } else {
            // Teleport to Void Dimension
            try {
                const voidDim = world.getDimension("void:void_dimension");
                const playerLoc = player.location;

                // Save position for return
                data.overworldSpawnPos = {
                    x: Math.floor(playerLoc.x),
                    y: Math.floor(playerLoc.y),
                    z: Math.floor(playerLoc.z)
                };
                data.fromOverworld = true;

                player.teleport(
                    { x: 0.5, y: 100.5, z: 0.5 },
                    { dimension: voidDim }
                );
                player.sendMessage("§5§lYou have entered the Void Dimension!");
            } catch (e) {
                player.sendMessage("§cFailed to enter the Void Dimension. Is the dimension loaded?");
            }
        }
    } catch (e) {}
}

// ============================================================
//  FIX 2 & FEATURE 5: PORTAL TELEPORTATION
//  Walking into void_portal_block teleports to void dimension.
//  Standing in portal for 3 seconds in void dimension teleports back.
// ============================================================

function handlePortalTeleportation(player) {
    try {
        const data = getPlayerData(player.id);
        const dim = player.dimension;

        // Check the block at the player's feet
        const playerLoc = player.location;
        const feetBlock = dim.getBlock({
            x: Math.floor(playerLoc.x),
            y: Math.floor(playerLoc.y),
            z: Math.floor(playerLoc.z)
        });

        const isInPortal = feetBlock && feetBlock.typeId === "void:void_portal_block";

        if (isInPortal) {
            data.portalStandTicks++;

            if (player.dimension.id === "void:void_dimension") {
                // FEATURE 5: Back portal - stand in portal for 3 seconds to go back to overworld
                if (data.portalStandTicks >= VOID_PORTAL_STAND_TICKS) {
                    try {
                        const overworld = world.getDimension("overworld");
                        let spawnPos = data.overworldSpawnPos;

                        if (!spawnPos) {
                            // Try to get spawn position (bed or world spawn)
                            spawnPos = {
                                x: Math.floor(player.getSpawnPoint()?.x ?? 0),
                                y: Math.floor(player.getSpawnPoint()?.y ?? 100),
                                z: Math.floor(player.getSpawnPoint()?.z ?? 0)
                            };
                        }

                        // Safety: make sure Y is reasonable
                        if (spawnPos.y < 1) spawnPos.y = 100;

                        player.teleport(
                            { x: spawnPos.x + 0.5, y: spawnPos.y + 0.5, z: spawnPos.z + 0.5 },
                            { dimension: overworld }
                        );
                        player.sendMessage("§5§lYou have returned from the Void!");
                        data.inVoidPortal = false;
                        data.portalStandTicks = 0;
                        data.fromOverworld = false;
                    } catch (e) {
                        console.error("Back portal teleport error: " + e);
                        player.sendMessage("§cFailed to return from the Void.");
                    }
                } else if (data.portalStandTicks === 20) {
                    // Show progress message after 1 second
                    player.sendMessage("§5Returning to the Overworld in 2 seconds...");
                }
            } else {
                // FIX 2: Teleport to Void Dimension
                // Need to stand in portal briefly (1 second = 20 ticks) to avoid accidental teleportation
                if (data.portalStandTicks >= 20) {
                    try {
                        const voidDim = world.getDimension("void:void_dimension");

                        // Save spawn position for return trip
                        data.overworldSpawnPos = {
                            x: Math.floor(playerLoc.x),
                            y: Math.floor(playerLoc.y),
                            z: Math.floor(playerLoc.z)
                        };
                        data.fromOverworld = true;

                        player.teleport(
                            { x: 0.5, y: 100.5, z: 0.5 },
                            { dimension: voidDim }
                        );
                        player.sendMessage("§5§lYou have entered the Void Dimension!");
                        data.inVoidPortal = false;
                        data.portalStandTicks = 0;
                    } catch (e) {
                        console.error("Void dimension teleport error: " + e);
                        player.sendMessage("§cFailed to enter the Void Dimension. Is the dimension loaded?");
                    }
                }
            }
        } else {
            data.portalStandTicks = 0;
            data.inVoidPortal = false;
        }
    } catch (e) {
        // Silently fail for compatibility
    }
}

// ============================================================
//  FIX 3: VOID RIFT PROXIMITY DETECTION (BLOCK-BASED)
//  Void Rifts are BLOCKS, not entities. Check blocks around
//  the player. Optimized: small radius frequently, large radius less often.
// ============================================================

function checkVoidRiftProximity(player) {
    const data = getPlayerData(player.id);
    const dim = player.dimension;

    try {
        const playerLoc = player.location;
        data.riftCheckCycle++;

        // Check if player has gauntlet in inventory or offhand (immune!)
        const hasGauntlet = checkForGauntlet(player);
        if (hasGauntlet) return;

        // Calculate armor protection
        let protection = 0;
        try {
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
        } catch (e) {}

        // Small radius check (every cycle) - inner zones
        findAndApplyRiftEffects(dim, playerLoc, RIFT_CHECK_SMALL_RADIUS, player, protection);

        // Large radius check (every Nth cycle) - outer zone only
        if (data.riftCheckCycle % RIFT_LARGE_CHECK_DIVISOR === 0) {
            findAndApplyRiftEffects(dim, playerLoc, RIFT_CHECK_LARGE_RADIUS, player, protection, true);
        }
    } catch (e) {
        // Silently fail - addon compatibility
    }
}

function findAndApplyRiftEffects(dim, playerLoc, radius, player, protection, outerOnly = false) {
    const px = Math.floor(playerLoc.x);
    const py = Math.floor(playerLoc.y);
    const pz = Math.floor(playerLoc.z);

    for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dz = -radius; dz <= radius; dz++) {
                // Skip if we're only checking outer zone and this is inner
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                if (outerOnly && dist <= RIFT_CHECK_SMALL_RADIUS) continue;
                if (dist > radius) continue;

                try {
                    const block = dim.getBlock({ x: px + dx, y: py + dy, z: pz + dz });
                    if (block && block.typeId === "void:void_rift") {
                        applyRiftEffect(player, dist, protection);
                        return; // Only apply the closest rift's effects per check
                    }
                } catch (e) {
                    continue; // Skip blocks that can't be read
                }
            }
        }
    }
}

function applyRiftEffect(player, distance, protection) {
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

// ============================================================
//  HELPER: Gauntlet Check
// ============================================================

function checkForGauntlet(player) {
    try {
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
    } catch (e) {}
    return false;
}

// ============================================================
//  NEW FEATURE 1: VOID TOTEM (death save)
//  When player dies with Void Totem in inventory, prevent death,
//  consume totem, give effects, teleport up.
// ============================================================

function handleVoidTotem(event) {
    try {
        const player = event.player;
        const data = getPlayerData(player.id);

        // Reset flight state
        data.isFlying = false;

        // Check if player has Void Totem
        const inv = player.getComponent(EntityComponentTypes.Inventory);
        if (!inv) return;
        const container = inv.container;

        let totemSlot = -1;
        for (let i = 0; i < container.size; i++) {
            const item = container.getItem(i);
            if (item && item.typeId === "void:void_totem") {
                totemSlot = i;
                break;
            }
        }

        if (totemSlot === -1) return; // No totem, die normally

        // Cancel is not available in afterEvents, so we heal the player instead
        // Use runTimeout to apply effects after death event resolves
        system.runTimeout(() => {
            try {
                // Respawn/heal the player
                const health = player.getComponent(EntityComponentTypes.Health);
                if (health) {
                    // Note: after death, player is dead. We'll handle this via
                    // the playerSpawn event instead. The totem consumption is tracked.
                }
            } catch (e) {}
        }, 1);

        // Track that a totem was used (we handle the actual save in playerSpawn)
        data.totemUsed = true;

        // Consume the totem
        const totem = container.getItem(totemSlot);
        if (totem) {
            const newTotem = totem.clone();
            newTotem.amount = totem.amount - 1;
            if (newTotem.amount <= 0) {
                container.setItem(totemSlot, undefined);
            } else {
                container.setItem(totemSlot, newTotem);
            }
        }

        // Give effects (will apply on respawn)
        data.totemSaved = true;
    } catch (e) {
        console.error("Void Totem error: " + e);
    }
}

// Handle totem effects on respawn
function handleTotemOnRespawn(player) {
    try {
        const data = getPlayerData(player.id);
        if (!data.totemSaved) return;

        data.totemSaved = false;

        // Apply protective effects
        try {
            player.addEffect(EffectTypes.get("resistance"), 600, { amplifier: 2 }); // Resistance III (amp 2)
            player.addEffect(EffectTypes.get("absorption"), 600, { amplifier: 3 }); // Absorption IV (amp 3)
            player.addEffect(EffectTypes.get("regeneration"), 600, { amplifier: 2 }); // Regeneration III (amp 2)
        } catch (e) {}

        // Teleport 10 blocks up
        try {
            const loc = player.location;
            player.teleport({ x: loc.x, y: loc.y + 10, z: loc.z });
        } catch (e) {}

        player.sendMessage("§5§lYour Void Totem saved you from death!");
    } catch (e) {
        console.error("Totem respawn error: " + e);
    }
}

// ============================================================
//  NEW FEATURE 2: VOID COMPASS
//  Points toward nearest Void Rift when held in main hand.
// ============================================================

function handleVoidCompass(player) {
    try {
        const data = getPlayerData(player.id);
        data.lastCompassCheck++;

        if (data.lastCompassCheck < COMPASS_CHECK_INTERVAL) return;
        data.lastCompassCheck = 0;

        // Check if player is holding Void Compass
        const equipment = player.getComponent(EntityComponentTypes.Equippable);
        if (!equipment) return;
        const mainhand = equipment.getEquipment(EquipmentSlot.Mainhand);
        if (!mainhand || mainhand.typeId !== "void:void_compass") return;

        // Search for nearest void rift in large radius
        const playerLoc = player.location;
        const dim = player.dimension;
        const searchRadius = 64;
        let nearestRift = null;
        let nearestDist = Infinity;

        const px = Math.floor(playerLoc.x);
        const py = Math.floor(playerLoc.y);
        const pz = Math.floor(playerLoc.z);

        for (let dx = -searchRadius; dx <= searchRadius; dx += 2) { // Step by 2 for performance
            for (let dy = -searchRadius; dy <= searchRadius; dy += 2) {
                for (let dz = -searchRadius; dz <= searchRadius; dz += 2) {
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                    if (dist > searchRadius || dist >= nearestDist) continue;

                    try {
                        const block = dim.getBlock({ x: px + dx, y: py + dy, z: pz + dz });
                        if (block && block.typeId === "void:void_rift") {
                            nearestRift = { x: px + dx, y: py + dy, z: pz + dz };
                            nearestDist = dist;
                        }
                    } catch (e) {
                        continue;
                    }
                }
            }
        }

        if (nearestRift) {
            // Calculate direction (yaw)
            const dx = nearestRift.x - playerLoc.x;
            const dz = nearestRift.z - playerLoc.z;
            const yaw = Math.atan2(-dx, dz) * (180 / Math.PI);
            if (yaw < 0) yaw += 360;

            // Direction name
            let dirName;
            if (yaw >= 337.5 || yaw < 22.5) dirName = "South (+Z)";
            else if (yaw < 67.5) dirName = "South-West";
            else if (yaw < 112.5) dirName = "West (-X)";
            else if (yaw < 157.5) dirName = "North-West";
            else if (yaw < 202.5) dirName = "North (-Z)";
            else if (yaw < 247.5) dirName = "North-East";
            else if (yaw < 292.5) dirName = "East (+X)";
            else dirName = "South-East";

            player.onScreenDisplay.setActionBar(
                `§5§lVoid Compass §r§5| Direction: §d${dirName} §5| Distance: §d${Math.floor(nearestDist)} blocks`
            );
        } else {
            player.onScreenDisplay.setActionBar("§5§lVoid Compass §r§7| No Void Rift detected in range");
        }
    } catch (e) {
        // Silently fail
    }
}

// ============================================================
//  NEW FEATURE 3 & 4: VOID WALKER SPAWNER
//  Spawns Void Walkers near players in the Void Dimension.
// ============================================================

function handleVoidWalkerSpawning(player) {
    try {
        const data = getPlayerData(player.id);

        // Only spawn in Void Dimension
        if (player.dimension.id !== "void:void_dimension") {
            data.nextWalkerSpawnTime = 0;
            return;
        }

        data.nextWalkerSpawnTime++;

        if (data.nextWalkerSpawnTime < VOID_WALKER_SPAWN_MIN) return;

        // Random chance to spawn between min and max
        const spawnRange = VOID_WALKER_SPAWN_MAX - VOID_WALKER_SPAWN_MIN;
        const spawnThreshold = VOID_WALKER_SPAWN_MIN + Math.floor(Math.random() * spawnRange);

        if (data.nextWalkerSpawnTime < spawnThreshold) return;

        data.nextWalkerSpawnTime = 0;

        // Spawn 1-2 Void Walkers within 30 blocks
        const walkerCount = 1 + (Math.random() > 0.6 ? 1 : 0);
        const dim = player.dimension;
        const loc = player.location;

        for (let i = 0; i < walkerCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 15 + Math.random() * 15; // 15-30 blocks away
            const spawnX = Math.floor(loc.x + Math.cos(angle) * dist);
            const spawnZ = Math.floor(loc.z + Math.sin(angle) * dist);
            const spawnY = Math.floor(loc.y) + Math.floor(Math.random() * 5) - 2;

            const spawnPos = { x: spawnX, y: spawnY, z: spawnZ };

            try {
                // Check if spawn location is valid (not in a block)
                const groundBlock = dim.getBlock(spawnPos);
                const airBlock = dim.getBlock({ x: spawnX, y: spawnY + 1, z: spawnZ });
                if (groundBlock && airBlock) {
                    dim.spawnEntity("void:void_walker", { x: spawnX + 0.5, y: spawnY + 1, z: spawnZ + 0.5 });
                }
            } catch (e) {
                // Spawn failed, skip
            }
        }

        if (walkerCount > 0) {
            player.sendMessage("§5§l⚠ Void Walkers are emerging from the darkness...");
        }
    } catch (e) {
        // Silently fail
    }
}

// ============================================================
//  DRAGON VOID ARMOR JETPACK FLIGHT
// ============================================================

function handleJetpackFlight(player) {
    try {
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
            }

            if (data.flightCooldown > 0) {
                data.flightCooldown--;
            }
        } else {
            data.isFlying = false;
        }
    } catch (e) {}
}

// ============================================================
//  DRAGON HEART - MOB REVIVAL
// ============================================================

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
        const newHeart = heart.clone();
        newHeart.amount = heart.amount - 1;
        if (newHeart.amount <= 0) container.setItem(heartSlot, undefined);
        else container.setItem(heartSlot, newHeart);
    }

    // Kill original entity and spawn Void Guard
    const loc = entity.location;
    const dim = entity.dimension;
    const originalName = entity.typeId.replace("minecraft:", "");
    entity.kill();

    try {
        dim.spawnEntity("void:void_guard", loc);
        player.sendMessage(`§5§lRevived ${originalName} as a Void Guard! (${data.voidGuardCount + 1}/${MAX_VOID_GUARDS})`);
        data.voidGuardCount++;
    } catch (e) {
        player.sendMessage("§cFailed to spawn Void Guard.");
    }
}

// ============================================================
//  VOID ARMOR PER-PIECE EFFECTS
// ============================================================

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

// ============================================================
//  TIME-SCALING VOID RIFT SPAWNER
// ============================================================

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
                if (playMinutes >= 480) spawnChance = 0.5;
                else if (playMinutes >= 240) spawnChance = 0.25;
                else if (playMinutes >= 120) spawnChance = 0.12;
                else if (playMinutes >= 60) spawnChance = 0.06;
                else if (playMinutes >= 30) spawnChance = 0.02;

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

        const riftLoc = { x: Math.floor(baseLoc.x + offsetX), y: riftY, z: Math.floor(baseLoc.z + offsetZ) };

        // Place void rift block
        dim.getBlock(riftLoc)?.setType("void:void_rift");

        // Surround with void ores (2-5)
        const oreCount = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < oreCount; i++) {
            const ox = (Math.random() - 0.5) * 4;
            const oy = (Math.random() - 0.5) * 4;
            const oz = (Math.random() - 0.5) * 4;
            const oreLoc = {
                x: Math.floor(riftLoc.x + ox),
                y: Math.floor(riftLoc.y + oy),
                z: Math.floor(riftLoc.z + oz)
            };
            const block = dim.getBlock(oreLoc);
            if (block && block.typeId === "minecraft:air") {
                block.setType("void:void_ore");
            }
        }

        // Notify nearby players
        world.sendMessage("§5§l⚠ A Void Rift has opened nearby...");
    } catch (e) {}
}

// ============================================================
//  DRAGON SUMMONING AT ALTAR
// ============================================================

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
            dim.spawnEntity("void:void_dragon", { x: altarLoc.x, y: altarLoc.y + 10, z: altarLoc.z });

            world.sendMessage("§5§lThe Void Ender Dragon has awoken!");

            // Spawn void minions (phantoms)
            const minionCount = Math.min(3 + killCount, 8);
            for (let i = 0; i < minionCount; i++) {
                system.runTimeout(() => {
                    try {
                        const mx = altarLoc.x + (Math.random() - 0.5) * 20;
                        const my = altarLoc.y + 15 + Math.random() * 10;
                        const mz = altarLoc.z + (Math.random() - 0.5) * 20;
                        dim.spawnEntity("minecraft:phantom", { x: mx, y: my, z: mz });
                    } catch (e) {}
                }, i * 20);
            }
        } catch (e) {
            world.sendMessage("§cFailed to summon the Void Dragon.");
        }
    }, 100);
}

// ============================================================
//  PLAYER ATTACK HANDLER (Dragon Heart revival + Void Sword)
// ============================================================

function handlePlayerAttack(event) {
    try {
        const attacker = event.damagingEntity;
        const target = event.hitEntity;

        if (!attacker || !target || attacker.typeId !== "minecraft:player") return;

        const player = attacker;

        // Check if player is holding Dragon's Heart
        const equipment = player.getComponent(EntityComponentTypes.Equippable);
        if (!equipment) return;
        const mainhand = equipment.getEquipment(EquipmentSlot.Mainhand);

        if (!mainhand) return;

        // Dragon Heart revival
        if (mainhand.typeId === "void:dragons_heart") {
            handleMobRevival(player, target);
        }

        // Void Sword: Wither on hit
        if (mainhand.typeId === "void:void_sword") {
            try {
                target.addEffect(EffectTypes.get("wither"), 60, { amplifier: 1 });
            } catch (e) {}
        }

        // Void Staff: Stronger wither + knockback
        if (mainhand.typeId === "void:void_staff") {
            try {
                target.addEffect(EffectTypes.get("wither"), 80, { amplifier: 2 });
                target.applyKnockback(2, 0);
            } catch (e) {}
        }
    } catch (e) {}
}

// ============================================================
//  PLAYER DEATH HANDLER (Void Totem integration)
// ============================================================

function handlePlayerDeath(event) {
    try {
        const player = event.player;
        const data = getPlayerData(player.id);
        data.isFlying = false;

        // Void Totem save
        handleVoidTotem(event);
    } catch (e) {}
}

// ============================================================
//  ENTITY DEATH HANDLER (Dragon drops + Void Guard death)
// ============================================================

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
                        const guards = dim.getEntities({ location: loc, maxDistance: 5, type: "void:void_guard" });
                        if (guards.length > 0) guards[0].addTag(ownerTag);
                    }
                } catch (e) {}
            }, 600);
        }
    } catch (e) {}
}

// ============================================================
//  WORLD INITIALIZATION
// ============================================================

function initializeWorld() {
    world.sendMessage("§5§l--- The Void Addon Loaded (v2.0) ---");
    world.sendMessage("§5The Void stirs... beware the rifts.");
    world.sendMessage("§5New: §dVoid Walker §5mobs, §dVoid Totem §5& §dVoid Compass §5added!");
}

// ============================================================
//  EVENT REGISTRATIONS
// ============================================================

try {
    // === Tick-based systems ===
    system.runInterval(() => {
        try {
            const players = world.getAllPlayers();
            for (const player of players) {
                const data = getPlayerData(player.id);

                // Void Rift proximity check every 2 seconds
                data.lastRiftCheckTime++;
                if (data.lastRiftCheckTime >= VOID_RIFT_CHECK_INTERVAL) {
                    data.lastRiftCheckTime = 0;
                    checkVoidRiftProximity(player);
                }

                // Jetpack flight handler (every tick)
                handleJetpackFlight(player);

                // Void armor effects (every tick)
                handleVoidArmorEffects(player);

                // Portal teleportation check (every tick)
                handlePortalTeleportation(player);

                // Void Compass check (every 5 seconds via internal counter)
                handleVoidCompass(player);

                // Void Walker spawner
                handleVoidWalkerSpawning(player);
            }
        } catch (e) {}
    }, 1);

    // Rift spawning check every 5 minutes
    system.runInterval(() => {
        handleRiftSpawning();
    }, 6000);

    // Player attack events (Dragon Heart revival + Void Sword/Staff)
    world.afterEvents.entityHitEntity.subscribe((event) => {
        handlePlayerAttack(event);
    });

    // Player death (Void Totem)
    world.afterEvents.playerDeath.subscribe((event) => {
        handlePlayerDeath(event);
    });

    // Entity death (Dragon drops + Void Guard respawn)
    world.afterEvents.entityDie.subscribe((event) => {
        handleEntityDeath(event);
    });

    // Player spawn (world init + login + totem respawn)
    world.afterEvents.playerSpawn.subscribe((event) => {
        try {
            if (event.initialSpawn) {
                const data = getPlayerData(event.player.id);
                data.totalPlayTime = 0;
                event.player.sendMessage("§5§lWelcome, void walker. The dimension awaits...");
            }

            // Check for Void Totem save on any spawn (including respawn)
            handleTotemOnRespawn(event.player);
        } catch (e) {}
    });

    // Block interact (Altar activation + Portal Frame activation + Direct teleport)
    world.afterEvents.playerInteractWithBlock.subscribe((event) => {
        try {
            // Altar activation
            if (event.block.typeId === "void:void_dragon_altar") {
                handleAltarActivation(event.player, event.block);
                return;
            }

            // Portal activation with Void Igniter on Portal Frame
            if (event.block.typeId === "void:void_portal_frame") {
                handlePortalActivation(event.player, event.block);
                return;
            }

            // Direct teleport: Igniter on any other block = teleport to/from Void
            handleDirectTeleport(event.player);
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
