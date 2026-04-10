<div align="center">

# 🌌 Void Addon

**The Void consumes all...**

*A massive Minecraft Bedrock Edition addon featuring the Void Dimension, Void Ender Dragon, Void Rift world-threatening system, Dragon's Heart mob revival, Gauntlet of the Fallen, and Dragon Void Armor with jetpack flight.*

[![Minecraft Bedrock](https://img.shields.io/badge/Minecraft-Bedrock_Edition-green?logo=Minecraft&logoColor=white)](https://www.minecraft.net)
[![MC Version](https://img.shields.io/badge/Engine-1.21.0%2B-blue)](https://minecraft.wiki)
[![Addon Version](https://img.shields.io/badge/Addon-v1.0.0-purple)]()
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Files](https://img.shields.io/badge/Total_Files-136+-orange)]()

![Void Addon Banner](pack_icon.png)

[Download Latest](#-download--releases) · [Installation](#-installation) · [How to Play](#-how-to-play) · [Item Catalog](#-items--blocks-catalog) · [Contributing](#-contributing)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
  - [Materials & Crafting](#-materials--crafting)
  - [The Void Dimension](#-the-void-dimension)
  - [Void Rift System](#-void-rift-system)
  - [Void Ender Dragon](#-void-ender-dragon)
  - [Dragon's Heart — Mob Revival](#-dragons-heart--mob-revival)
  - [Gauntlet of the Fallen](#-gauntlet-of-the-fallen)
  - [Dragon Void Armor — Jetpack Flight](#-dragon-void-armor--jetpack-flight)
  - [Special Items](#-special-items)
  - [Void Walker](#-void-walker)
- [Download & Releases](#-download--releases)
- [Installation](#-installation)
- [How to Play](#-how-to-play)
- [Items & Blocks Catalog](#-items--blocks-catalog)
- [Crafting Recipes](#-crafting-recipes)
- [Entities](#-entities)
- [Armor Effects](#-armor-effects)
- [File Structure](#-file-structure)
- [Technical Details](#-technical-details)
- [Contributing](#-contributing)
- [License](#-license)
- [Credits](#-credits)

---

## 🌟 Overview

Void Addon is a comprehensive Minecraft Bedrock Edition addon that introduces an entirely new dimension, progression system, boss fight, and world-threatening mechanic. With over 30 custom items, 7 custom blocks, 3 custom entities, a fully scripted behavior system, and AI-generated textures, this addon transforms your Minecraft experience into a dark and challenging journey through the Void.

The addon uses the Minecraft Bedrock Script API (`@minecraft/server`) for all custom logic, including portal activation, dimension teleportation, rift proximity detection with zone-based lethality, jetpack flight mechanics, mob revival, time-scaling world events, and a full boss summoning ritual. Every interaction is handled through a 1,000+ line JavaScript behavior script that runs server-side for optimal performance.

---

## ✨ Features

### 🔨 Materials & Crafting

The Void progression system is built around six core materials that players discover, mine, smelt, and craft into increasingly powerful gear. Each material serves a specific purpose in the crafting chain, and the progression from basic Void Ore all the way to Dragon Void Armor represents a significant in-game journey that will test even experienced players.

| Material | Source | Used For |
|---|---|---|
| Void Ore | Underground (Y -30 to -60) or from Rifts | Smelting into Ingots |
| Void Ingot | Smelted from Ore or crafted from Nuggets | Tools, Armor, Blocks |
| Void Nugget | Dropped by Void Walkers | Crafting Ingots |
| Void Dust | Dropped by Void Walkers | Crafting Crystals |
| Void Crystal | Crafted from Dust | Portal construction, Dragon summoning |
| Void Gem | Crafted from Crystals | Talisman, Compass |

The crafting tree branches into multiple paths: players can forge a complete set of Void tools (Sword, Pickaxe, Axe, Shovel, Hoe) that outperform Netherite, craft full Void Armor with per-piece passive effects, or save materials for the endgame Dragon Void Armor set that grants jetpack flight. Each tier of equipment requires increasingly rare materials, ensuring that progression feels rewarding and deliberate rather than grind-heavy.

### 🌌 The Void Dimension

The Void Dimension is a custom-built dark dimension accessed through a player-constructed Void Portal. The dimension features a haunting purple sky with dense fog, floating islands made of Void Stone, scattered deposits of Void Crystal Ore, and an ever-present sense of danger. Void Walkers patrol the dimension, spawning near players every 30 to 60 seconds, creating a hostile environment where you must always stay alert.

The portal system works through a fully scripted mechanic: players build a rectangular frame using Void Portal Frames, then activate it with a Void Igniter (which is consumed on use). The script detects the frame structure, fills the interior with Void Portal Blocks, and handles teleportation both into and out of the dimension. Returning from the Void requires standing in a portal block for 3 seconds, during which you receive a countdown message. The portal remembers your overworld position, so you always return to where you entered.

### 🌀 Void Rift System

Void Rifts are the addon's signature world-threatening mechanic. These lethal purple blocks spawn floating in the sky (Y 120-200) near players on a time-scaling schedule. The longer you play, the more frequently rifts appear — starting at a 2% chance every 5 minutes after 30 minutes of playtime, scaling up to a 50% chance after 8 hours. Each rift is surrounded by 2-5 Void Ore blocks, creating floating loot islands that tempt brave players to investigate.

Rift proximity is divided into four danger zones, each with distinct effects that are modified by the player's Void Armor protection (15% reduction per armor piece):

- **Touching (0-2 blocks):** 75% death chance per check cycle — approaching a rift is almost certainly fatal without protection.
- **Very Close (2-4 blocks):** 25% death chance — still extremely dangerous, even with some armor.
- **Warning Zone (4-8 blocks):** Wither II and Slowness effects applied periodically, creating a hazardous approach corridor.
- **Pull Zone (8-16 blocks):** Mild Wither effect, serving as an early warning system that something dangerous is nearby.

The only way to safely interact with rifts is by equipping the Gauntlet of the Fallen, which grants complete immunity to all rift damage and allows you to mine the rift blocks for their valuable contents. Without it, approaching a rift is a death sentence.

### 🐉 Void Ender Dragon

The Void Ender Dragon is a 600 HP custom boss entity with scaling difficulty. Unlike the vanilla Ender Dragon, this boss can be resummoned multiple times, with each subsequent fight becoming harder based on the player's dragon kill count. The dragon summons Phantom minions during the fight — starting with 3 Phantoms for the first kill and scaling up to 8 Phantoms for veteran dragon hunters.

**Summoning Ritual:** To summon the Void Dragon, players must place a Void Dragon Altar and surround it with at least 5 Void Crystal Ore blocks within a 2-block radius. The Gauntlet of the Fallen must be equipped in the offhand. Upon activation, the crystals are consumed, the player receives Wither and Blindness effects (the "Void Storm"), and after a 5-second dramatic delay, the dragon spawns 10 blocks above the altar along with its Phantom minions.

**Dragon Drops:** Defeating the Void Dragon yields four legendary items:
- **Dragon's Heart** — Used to revive hostile mobs as loyal Void Guards
- **Gauntlet of the Fallen** — Grants immunity to Void Rift damage and allows mining rift blocks
- **Dragon's Scale** — Crafting material for Dragon Void Armor
- **Void Wings** — Rare drop, cosmetic and functional item

### 🐾 Dragon's Heart — Mob Revival

The Dragon's Heart introduces a unique mob revival mechanic. When a player holds the Dragon's Heart in their main hand and attacks a hostile mob that is below 20% health, the mob is consumed and transformed into a Void Guard — a loyal companion that fights alongside the player. Each player can have up to 10 Void Guards active simultaneously, and guards respawn 30 seconds after being killed.

The revival system supports 21 different mob types, including Zombies, Skeletons, Creepers, Spiders, Blazes, Piglin Brutes, Ravagers, and Evokers. This creates an interesting strategic choice: do you kill these mobs for their normal drops, or weaken them and spend a rare Dragon's Heart to convert them into a permanent ally? For players who invest heavily in this mechanic, building an army of Void Guards becomes a viable strategy for handling the increasingly dangerous Void environment.

### 🧤 Gauntlet of the Fallen

The Gauntlet of the Fallen is a legendary offhand item that serves two critical functions. First, it provides complete immunity to all Void Rift damage effects, making it the only way to safely approach and mine Void Rift blocks. Second, it grants bonus punch damage when used as a melee weapon. The Gauntlet is a drop from the Void Ender Dragon, making it both a reward for defeating the boss and an essential tool for endgame rift farming.

The immunity check runs every 2 seconds and scans the player's inventory and offhand slot. Even if the Gauntlet is in your inventory (not equipped), you are still protected. This design choice ensures players don't accidentally lose their progress by unequipping the item at the wrong moment.

### 🚀 Dragon Void Armor — Jetpack Flight

The Dragon Void Armor is the ultimate endgame armor set, consisting of four pieces: Helmet, Chestplate, Leggings, and Boots. When all four pieces are equipped simultaneously, the player gains access to a jetpack flight mechanic that provides 60 seconds of creative-style flying followed by a 2-minute cooldown period. During flight, the player receives Slow Falling effects to prevent fall damage when the jetpack depletes.

Beyond the flight mechanic, each piece of Dragon Void Armor provides its own set of passive effects:
- **Helmet:** Night Vision + Resistance II
- **Chestplate:** Resistance III + Absorption III
- **Leggings:** Speed II + Jump Boost II
- **Boots:** Slow Falling
- **Full Set Bonus:** Fire Resistance

Crafting the full Dragon Void Armor set requires multiple Void Dragon kills, as each piece needs Dragon Scales obtained from dragon loot tables. This ensures that the armor represents a significant time investment and mastery of the dragon fight.

### 🛡️ Special Items

The addon includes several utility items that enhance exploration and survival in the Void:

- **Void Totem** — Functions as an enhanced version of the vanilla Totem of Undying. When a player dies with a Void Totem in their inventory, the totem is consumed and the player is saved. Upon respawn, the player receives Resistance III, Absorption IV, and Regeneration III for 30 seconds, and is teleported 10 blocks upward to escape whatever killed them. This makes the Void Totem invaluable for rift exploration and dragon fights.

- **Void Compass** — When held in the main hand, the Void Compass performs a 64-block radius scan every 5 seconds to locate the nearest Void Rift. It displays the direction and distance on the action bar, using Minecraft's cardinal direction system. This is essential for players who want to locate and mine rifts without the Gauntlet's protection.

- **Void Staff** — A ranged weapon that applies Wither III (80 ticks) and knockback on hit. It serves as a powerful alternative to the Void Sword for players who prefer keeping distance from enemies.

- **Void Arrow** — Craftable ammunition that can be used with any bow. It provides a reliable ranged attack option for Void combat.

- **Void Shield** — A craftable shield that provides standard block functionality with Void-themed aesthetics.

- **Void Talisman** — A utility accessory crafted from Void Gems that provides passive benefits.

- **Void Furnace** — A custom furnace block used for Void material processing.

- **Void Igniter** — The key item for activating Void Portals. One Igniter is consumed per portal activation.

- **Void Portal Frame** — The structural block used to build the portal frame.

- **Void Dragon Egg** — A trophy item dropped by the Void Dragon, similar to the vanilla Dragon Egg.

### 👾 Void Walker

The Void Walker is a custom hostile mob that spawns exclusively in the Void Dimension. With 80 HP, high movement speed, and knockback resistance, Void Walkers are significantly more dangerous than most overworld mobs. They spawn near players every 30-60 seconds in groups of 1-2, making the Void Dimension a constantly hostile environment.

Void Walkers drop Void Dust and Void Nuggets, making them the primary renewable source of these materials in the Void Dimension. This creates an interesting gameplay loop where players must fight these dangerous mobs to gather the materials needed for Void Crystal and Void Gem crafting. The spawn system uses a randomized timer between minimum and maximum intervals, preventing players from predicting exactly when the next attack will come.

---

## 📥 Download & Releases

### Bedrock Edition

| Version | File | Target MC Version | Size | Status |
|---|---|---|---|---|
| **v1.0.0** | `VoidAddon_v1.0.mcaddon` | Bedrock 1.21.132 | ~491 KB | ✅ Stable |
| **v1.27.0** | `VoidAddon_v1.27.0.mcaddon` | Bedrock 1.21.3+ (latest) | ~493 KB | ✅ Latest |

### Java Edition

| Version | File | Target MC Version | Status |
|---|---|---|---|
| **v1.0.0-JE** | `VoidAddon_v1.0.0-JE.zip` | Java **1.21.5** | 🔜 Planned |
| **v1.21.5-JE** | `VoidAddon_v1.21.5-JE.zip` | Java **1.21.5** (latest stable) | 🔜 Planned |

> **Note:** The Minecraft Java Edition 1.21.5 is the latest stable release as of April 2026. The Java Edition port is planned and will be delivered as a combined Data Pack + Resource Pack `.zip` file. Java Edition addons use a different architecture (Data Packs for recipes/loot/dimension + Resource Packs for textures/models) compared to Bedrock's `.mcaddon` format.

### Version Compatibility

```
Minecraft Bedrock Edition:
  1.21.0+  ✅ Supported (min_engine_version)
  1.21.132 ✅ Tested & Recommended
  1.26.3   ✅ Latest Release

Minecraft Java Edition:
  1.21.5   🔜 Planned Port
```

---

## 📦 Installation

### Bedrock Edition (Android, iOS, Windows, Console)

1. **Download** the latest `.mcaddon` file from the [Releases](#-download--releases) section above.
2. **Open** the downloaded file — Minecraft will automatically import both the Behavior Pack and Resource Pack.
3. **Create** a new world or edit an existing one.
4. **Activate** both packs in the world settings:
   - Go to **Settings → Add-Ons → Behavior Packs** → Activate "Void Addon - Behavior Pack"
   - Go to **Settings → Add-Ons → Resource Packs** → Activate "Void Addon - Resource Pack"
5. **Enable** Experiments (if required by your MC version):
   - Go to **Settings → Experiments** → Enable "Beta APIs" and "Holiday Creator Features"
6. **Play!** Start your world and begin your Void journey.

### Troubleshooting

| Issue | Solution |
|---|---|
| Packs don't appear | Restart Minecraft completely and re-import the `.mcaddon` file |
| Script errors on world load | Make sure "Beta APIs" experiment is enabled in world settings |
| Textures appear as purple/black cubes | Ensure the Resource Pack is activated alongside the Behavior Pack |
| Portal won't activate | Check that you have at least 3 Void Portal Frames arranged to enclose air blocks |
| Dimension teleport fails | Ensure the Void Dimension is generated — try creating a new world |

---

## 🎮 How to Play

### Getting Started

The Void progression system is designed to naturally introduce players to each new mechanic as they advance. Here's a step-by-step guide to getting started:

1. **Mine Void Ore** — Search underground at Y-levels -30 to -60 for Void Ore blocks. Each ore block drops raw Void materials that can be smelted into Void Ingots in any furnace. Alternatively, keep an eye on the sky — Void Rifts that spawn over time are surrounded by Void Ore blocks that you can see from the surface.

2. **Craft Your First Void Tools** — Use Void Ingots at a crafting table to forge Void tools. Each tool is significantly stronger than its Netherite equivalent and applies Wither effects on hit. Start with the Void Pickaxe for faster mining and the Void Sword for combat.

3. **Build Void Armor** — Craft the four-piece Void Armor set for powerful passive effects: Night Vision from the Helmet, Slow Falling from the Boots, and general damage reduction that stacks with each piece. Each armor piece also reduces Void Rift damage by 15%.

4. **Construct the Void Portal** — Mine or craft Void Blocks and Void Portal Frames. Arrange the frames in a rectangular shape (minimum 3 frames) with air in the interior. Activate the portal with a Void Igniter, which is consumed in the process. Step into the portal and wait 1 second to teleport.

### Progression Path

```
⛏️ Mine Void Ore underground (Y -30 to -60) or find Void Ore near Rifts
  ↓
🔨 Smelt → Craft Void Tools, Void Armor, Void Blocks
  ↓
🧪 Craft Void Compass → Locate nearby Void Rifts
  ↓
🌀 Explore Rifts (dangerous!) → Collect rare materials
  ↓
🚪 Build Void Portal → Enter the Void Dimension
  ↓
💀 Fight Void Walkers → Farm Dust, Nuggets, Crystals
  ↓
🛕 Find Void Dragon Altar + 5 Void Crystals
  ↓
🐉 Summon & Defeat Void Ender Dragon
  ↓
💚 Dragon's Heart → Revive mobs as Void Guards (up to 10)
  ↓
🧤 Gauntlet of the Fallen → Safely mine Void Rifts
  ↓
🛡️ Dragon's Scale → Craft Dragon Void Armor
  ↓
🚀 Full Dragon Void Set → Jetpack Flight
  ↓
🏆 YOU ARE THE VOID LORD
```

### Advanced Tips

- **Rift Timing:** Void Rifts spawn based on cumulative playtime, not session time. Even if you leave and rejoin, the timer continues. After 8 hours of playtime, rifts spawn with a 50% chance every 5 minutes — be prepared.
- **Dragon Resummoning:** The Void Dragon can be fought multiple times. Each kill increases the Phantom minion count and tracks your kill count, making subsequent fights progressively harder.
- **Guard Army Strategy:** Save Dragon's Hearts from early dragon kills to build a Void Guard army. With 10 guards, you can safely farm Void Walkers in the dimension.
- **Rift Farming:** Once you have the Gauntlet, rifts become valuable resource nodes. Mine them for their contents and use the Void Compass to locate the nearest one.
- **Armor Stacking:** Void Armor pieces each reduce rift damage by 15%, meaning full Void Armor provides 60% damage reduction. Full Dragon Void Armor provides the same reduction but with much stronger combat effects.

---

## 📚 Items & Blocks Catalog

### Blocks (7)

| Block | Description | Obtained |
|---|---|---|
| `void:ore` | Void Ore — Contains raw Void materials | Underground Y -30 to -60, Rifts |
| `void:stone` | Void Stone — Native dimension building block | Void Dimension terrain |
| `void:block` | Void Block — Crafted storage/decoration block | Crafted from 9 Void Ingots |
| `void:portal_block` | Void Portal Block — Teleportation surface | Generated by portal activation |
| `void:crystal_ore` | Void Crystal Ore — Rare crystalline ore | Void Dimension, Crafting |
| `void:dragon_altar` | Void Dragon Altar — Boss summoning structure | Crafted from Void materials |
| `void:rift` | Void Rift — Lethal floating world event | Spawns naturally over time |

### Materials (6)

| Item | Description |
|---|---|
| `void:ingot` | Void Ingot — Primary crafting material |
| `void:nugget` | Void Nugget — 9 nuggets = 1 ingot |
| `void:dust` | Void Dust — Dropped by Void Walkers |
| `void:crystal` | Void Crystal — Used for portals and rituals |
| `void:gem` | Void Gem — Rare material for special items |
| `void:dragon_egg` | Void Dragon Egg — Trophy from the Void Dragon |

### Tools (5)

| Item | Damage/Speed | Special Effect |
|---|---|---|
| `void:sword` | Above Netherite | Wither II on hit (3 seconds) |
| `void:pickaxe` | Above Netherite | Fast mining |
| `void:axe` | Above Netherite | Wither on hit |
| `void:shovel` | Above Netherite | Fast digging |
| `void:hoe` | Above Netherite | Wither on hit |

### Void Armor Set (4)

| Item | Defense | Passive Effect |
|---|---|---|
| `void:helmet` | High | Night Vision |
| `void:chestplate` | High | — |
| `void:leggings` | High | — |
| `void:boots` | High | Slow Falling |

### Dragon Void Armor Set (4)

| Item | Defense | Passive Effects |
|---|---|---|
| `void:dragon_void_helmet` | Very High | Night Vision, Resistance II |
| `void:dragon_void_chestplate` | Very High | Resistance III, Absorption III |
| `void:dragon_void_leggings` | Very High | Speed II, Jump Boost II |
| `void:dragon_void_boots` | Very High | Slow Falling |
| **Full Set Bonus** | — | Fire Resistance + Jetpack Flight |

### Special Items (10)

| Item | Description |
|---|---|
| `void:staff` | Void Staff — Ranged weapon with Wither III + knockback |
| `void:arrow` | Void Arrow — Craftable ranged ammunition |
| `void:shield` | Void Shield — Standard shield with Void aesthetics |
| `void:talisman` | Void Talisman — Crafted from Void Gems |
| `void:furnace` | Void Furnace — Custom furnace for Void processing |
| `void:igniter` | Void Igniter — Activates Void Portals (consumed) |
| `void:compass` | Void Compass — Points to nearest Void Rift |
| `void:totem` | Void Totem — Saves from death once |
| `void:portal_frame` | Void Portal Frame — Portal construction block |
| `void:gauntlet_of_the_fallen` | Gauntlet of the Fallen — Rift immunity + mining |

### Dragon Drop Items (4)

| Item | Source | Description |
|---|---|---|
| `void:dragons_heart` | Void Dragon | Revive mobs as Void Guards |
| `void:gauntlet_of_the_fallen` | Void Dragon | Rift immunity + mining |
| `void:dragons_scale` | Void Dragon | Craft Dragon Void Armor |
| `void:void_wings` | Void Dragon | Rare cosmetic/functional item |

---

## 🔧 Crafting Recipes

The addon includes 31 crafting recipes covering the entire progression chain. Here are some key recipes:

### Core Material Recipes

| Recipe | Ingredients |
|---|---|
| Void Ingot (smelting) | 1 Void Ore → 1 Void Ingot |
| Void Ingot (from nuggets) | 9 Void Nuggets → 1 Void Ingot |
| Void Nugget | 1 Void Ingot → 9 Void Nuggets |
| Void Crystal | 4 Void Dust → 1 Void Crystal |
| Void Gem | 4 Void Crystal → 1 Void Gem |

### Tool Recipes (Shaped)

All Void tools follow standard Minecraft tool recipe patterns, replacing iron/gold/diamond with Void Ingots:
- **Void Sword:** 2 Ingots (blade) + 1 Stick (handle)
- **Void Pickaxe:** 3 Ingots (head) + 2 Sticks (handle)
- **Void Axe:** 3 Ingots (head) + 2 Sticks (handle)
- **Void Shovel:** 1 Ingot (head) + 1 Stick (handle)
- **Void Hoe:** 2 Ingots (head) + 2 Sticks (handle)

### Armor Recipes (Shaped)

All Void armor follows standard armor recipe patterns using Void Ingots:
- **Void Helmet:** 5 Ingots
- **Void Chestplate:** 8 Ingots
- **Void Leggings:** 7 Ingots
- **Void Boots:** 4 Ingots

### Endgame Recipes

| Recipe | Key Ingredients |
|---|---|
| Dragon Void Helmet | Dragon's Scale + Void materials |
| Dragon Void Chestplate | Dragon's Scale + Void materials |
| Dragon Void Leggings | Dragon's Scale + Void materials |
| Dragon Void Boots | Dragon's Scale + Void materials |
| Void Totem | Void Crystal + Void Gem |
| Void Compass | Void Gem + Void materials |
| Void Staff | Void Crystal + Void materials |
| Void Talisman | Void Gem + Void materials |
| Gauntlet of the Fallen | Dragon's Scale + Void Crystal |

> **Full recipe details** are available in the `recipes/` folder within the Behavior Pack as JSON files.

---

## 👾 Entities

### Void Ender Dragon (`void:void_dragon`)

| Property | Value |
|---|---|
| Health | 600 HP |
| Behavior | Hostile Boss |
| Summoning | Void Dragon Altar + 5 Void Crystals + Gauntlet in offhand |
| Resummonable | Yes, difficulty scales with kill count |
| Phantom Minions | 3 + killCount (max 8) |
| Drops | Dragon's Heart, Gauntlet, Dragon's Scale, Void Wings, Void Dragon Egg |

### Void Guard (`void:void_guard`)

| Property | Value |
|---|---|
| Health | High |
| Behavior | Friendly (follows & defends owner) |
| Created From | Any of 21 hostile mob types via Dragon's Heart |
| Max Per Player | 10 |
| Respawn | 30 seconds after death |
| Valid Source Mobs | Zombie, Skeleton, Creeper, Spider, Cave Spider, Husk, Stray, Drowned, Phantom, Piglin Brute, Blaze, Ghast, Slime, Magma Cube, Pillager, Vindicator, Evoker, Witch, Ravager, Hoglin, Zoglin |

### Void Walker (`void:void_walker`)

| Property | Value |
|---|---|
| Health | 80 HP |
| Behavior | Hostile |
| Spawn Location | Void Dimension only |
| Spawn Rate | Every 30-60 seconds near players |
| Group Size | 1-2 |
| Drops | Void Dust, Void Nuggets |
| Special Traits | High speed, knockback resistance |

---

## 🛡️ Armor Effects

### Void Armor Per-Piece Effects

| Armor Piece | Effect | Amplifier | Duration |
|---|---|---|---|
| Void Helmet | Night Vision | I | Continuous |
| Void Boots | Slow Falling | I | Continuous |
| Each piece (any slot) | Rift Damage Reduction | 15% per piece | Always active |

### Dragon Void Armor Per-Piece Effects

| Armor Piece | Effects | Amplifiers | Duration |
|---|---|---|---|
| Dragon Void Helmet | Night Vision + Resistance | I + II | Continuous |
| Dragon Void Chestplate | Resistance + Absorption | III + III | Continuous |
| Dragon Void Leggings | Speed + Jump Boost | II + II | Continuous |
| Dragon Void Boots | Slow Falling | I | Continuous |
| **Full Set Bonus** | Fire Resistance | I | Continuous |
| **Full Set Bonus** | Jetpack Flight | — | 60s active / 120s cooldown |

---

## 📂 File Structure

```
VoidAddon/
├── Void_Behavior_Pack/
│   ├── manifest.json                    # Pack metadata & dependencies
│   ├── pack_icon.png                    # Pack icon (AI-generated)
│   ├── blocks/                          # 7 custom block definitions
│   │   ├── void_ore.json
│   │   ├── void_stone.json
│   │   ├── void_block.json
│   │   ├── void_portal_block.json
│   │   ├── void_crystal_ore.json
│   │   ├── void_dragon_altar.json
│   │   └── void_rift.json
│   ├── items/                           # 32 custom item definitions
│   │   ├── void_ingot.json
│   │   ├── void_nugget.json
│   │   ├── void_dust.json
│   │   ├── void_crystal.json
│   │   ├── void_gem.json
│   │   ├── void_sword.json
│   │   ├── void_pickaxe.json
│   │   ├── void_axe.json
│   │   ├── void_shovel.json
│   │   ├── void_hoe.json
│   │   ├── void_helmet.json
│   │   ├── void_chestplate.json
│   │   ├── void_leggings.json
│   │   ├── void_boots.json
│   │   ├── dragon_void_helmet.json
│   │   ├── dragon_void_chestplate.json
│   │   ├── dragon_void_leggings.json
│   │   ├── dragon_void_boots.json
│   │   ├── void_staff.json
│   │   ├── void_arrow.json
│   │   ├── void_shield.json
│   │   ├── void_talisman.json
│   │   ├── void_furnace.json
│   │   ├── void_igniter.json
│   │   ├── void_compass.json
│   │   ├── void_totem.json
│   │   ├── void_portal_frame.json
│   │   ├── dragons_heart.json
│   │   ├── gauntlet_of_the_fallen.json
│   │   ├── dragons_scale.json
│   │   ├── void_wings.json
│   │   └── void_dragon_egg.json
│   ├── entities/                        # 3 custom entity definitions
│   │   ├── void_dragon.json             # Void Ender Dragon boss
│   │   ├── void_guard.json              # Revived mob companion
│   │   └── void_walker.json             # Void Dimension hostile mob
│   ├── recipes/                         # 31 crafting recipes
│   ├── loot_tables/                     # 8 loot tables
│   ├── dimension/                       # Custom dimension definition
│   │   └── void_dimension.json
│   ├── biomes/                          # Custom biome
│   │   └── void_wastelands.json
│   └── scripts/
│       └── main.js                      # Main behavior script (1,000+ lines)
│
├── Void_Resource_Pack/
│   ├── manifest.json                    # Pack metadata
│   ├── pack_icon.png                    # Pack icon
│   ├── blocks.json                      # Block texture mappings
│   ├── attachables/                     # 10 armor/weapon attachables
│   ├── texts/
│   │   ├── en_US.lang                   # 48 translation entries
│   │   └── languages.json
│   ├── textures/
│   │   ├── terrain_texture.json
│   │   ├── item_texture.json
│   │   ├── textures_list.json
│   │   ├── blocks/                      # 7 block textures (AI-generated)
│   │   ├── items/                       # 30 item textures (AI-generated)
│   │   └── entity/                      # 2 entity textures (AI-generated)
│   └── manifests/
│       └── void_items.json              # Item catalog manifest
│
├── VoidAddon_v1.0.mcaddon              # Combined release (Bedrock 1.21.132)
├── VoidAddon_v1.27.0.mcaddon           # Combined release (Bedrock 1.21.3+)
├── README.md                            # This file
└── LICENSE                              # MIT License
```

**Total:** 136+ files | ~984 KB combined

---

## ⚙️ Technical Details

### Script API Dependencies

```json
{
  "@minecraft/server": "1.17.0-beta",
  "@minecraft/server-net": "1.0.0",
  "@minecraft/server-ui": "1.2.0"
}
```

### Engine Compatibility

- **Minimum Engine Version:** 1.21.0
- **Tested Versions:** 1.21.132, 1.26.3
- **Script Language:** JavaScript (ES2022+)
- **API Surface:** `@minecraft/server` stable + beta APIs

### Performance Considerations

The behavior script (`main.js`) is optimized for performance in several ways:

1. **Rift Proximity Detection** uses a two-tier radius check system. The inner 8-block radius is checked every 2 seconds (40 ticks), while the outer 16-block radius is only checked every third cycle (~6 seconds). This reduces CPU load by approximately 60% compared to checking the full radius every cycle.

2. **Void Compass** scanning operates on a 5-second interval with a step size of 2 blocks in each axis, reducing the search volume by 87.5% compared to checking every block in a 64-block radius.

3. **Void Walker Spawning** uses a randomized timer between 30-60 seconds to prevent predictable spawn patterns while maintaining consistent pressure.

4. **Void Rift Spawning** uses cumulative playtime tracking with a 5-minute check interval, ensuring minimal overhead during normal gameplay.

### Key Script Systems

| System | Tick Interval | Description |
|---|---|---|
| Rift Proximity | 40 ticks (2s) | Two-tier zone-based lethality check |
| Void Compass | 100 ticks (5s) | 64-block radius rift scanner |
| Walker Spawning | 600-1200 ticks | Randomized hostile mob spawner |
| Rift Spawning | 6000 ticks (5min) | Time-scaling world event spawner |
| Portal Teleport | 20 ticks (1s) | Portal stand detection & teleport |
| Armor Effects | 10 ticks (0.5s) | Continuous passive effect application |
| Jetpack Flight | 1 tick | Flight state & cooldown management |

---

## 🤝 Contributing

Contributions are welcome! Whether you want to fix bugs, add new features, improve textures, or enhance documentation, your help is appreciated.

### How to Contribute

1. **Fork** this repository
2. **Create** a feature branch: `git checkout -b feature/your-feature-name`
3. **Make** your changes and test thoroughly
4. **Commit** with descriptive messages: `git commit -m "Add new Void weapon"`
5. **Push** to your branch: `git push origin feature/your-feature-name`
6. **Open** a Pull Request with a clear description of your changes

### Contribution Areas

- **New Items/Blocks:** Add more Void-themed content
- **Texture Improvements:** Replace AI-generated textures with hand-crafted ones
- **Script Optimization:** Improve performance of proximity checks and spawning
- **Translation:** Add localization files for other languages
- **Bug Fixes:** Report and fix any issues found during testing
- **Java Edition Port:** Help port the addon to Minecraft Java Edition data pack format

### Development Setup

1. Clone the repository
2. Extract the `.mcaddon` file (it's a zip) to access individual packs
3. Edit JSON files and scripts with your preferred editor
4. Repackage as `.mcpack` files (zip with `.mcpack` extension) or combine both packs as `.mcaddon`
5. Test in Minecraft Bedrock Edition with experiments enabled

---

## 📄 License

This project is licensed under the **MIT License** — free to use, modify, and distribute.

```
MIT License

Copyright (c) 2026 Void Addon Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
```

See the [LICENSE](LICENSE) file for the full text.

---

## 🙏 Credits

| Role | Tool / Contribution |
|---|---|
| Addon Development | Super Z (AI Assistant) |
| Texture Generation | AI Image Generation (37 textures) |
| Script Development | Minecraft Bedrock Script API |
| Testing & Design | Community Feedback |
| Version Management | Bedrock 1.21.132 → 1.26.3 |

---

<div align="center">

**The Void consumes all... Will you conquer it?**

Made with ❤️ by [Super Z](https://z.ai)

</div>
