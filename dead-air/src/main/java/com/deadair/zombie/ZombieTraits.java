package com.deadair.zombie;

import com.deadair.DeadAirConfig;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.Tag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.animal.Chicken;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

/**
 * Persistent per-zombie traits, stored in the entity's Forge persistent data under "deadair".
 */
public final class ZombieTraits {
    private static final String ROOT = "deadair";

    private static CompoundTag tag(Mob mob) {
        CompoundTag data = mob.getPersistentData();
        if (!data.contains(ROOT, Tag.TAG_COMPOUND)) {
            data.put(ROOT, new CompoundTag());
        }
        return data.getCompound(ROOT);
    }

    public static void recordSpawnReason(Mob mob, MobSpawnType reason) {
        tag(mob).putString("spawn", reason.name());
    }

    /** Loads saved traits, or rolls them the first time this zombie enters a world. */
    public static void initialize(Zombie zombie, ZombieMind mind, ServerLevel level) {
        CompoundTag t = tag(zombie);
        if (t.getBoolean("init")) {
            mind.dormant = t.getBoolean("dormant");
            mind.runner = t.getBoolean("runner");
            mind.risen = t.getBoolean("risen");
            mind.hordeDay = t.contains("horde_day") ? t.getLong("horde_day") : -1;
            mind.riseAt = t.getLong("rise_at");
        } else {
            firstTimeSetup(zombie, mind, level, t.getString("spawn"));
            t.putBoolean("init", true);
            save(zombie, mind);
        }
        RandomSource random = zombie.getRandom();
        mind.dormantPitch = 35.0F + random.nextFloat() * 25.0F;
        mind.nextGroanAt = level.getGameTime() + 40 + random.nextInt(300);
    }

    private static void firstTimeSetup(Zombie zombie, ZombieMind mind, ServerLevel level, String spawnReason) {
        RandomSource random = zombie.getRandom();

        // Nothing corny: no toddlers, no chicken jockeys, no pumpkin hats.
        if (!DeadAirConfig.BABY_ZOMBIES.get() && zombie.isBaby()) {
            zombie.setBaby(false);
            if (zombie.getVehicle() instanceof Chicken chicken) {
                zombie.stopRiding();
                chicken.setChickenJockey(false);
            }
        }
        ItemStack head = zombie.getItemBySlot(EquipmentSlot.HEAD);
        if (head.is(Items.CARVED_PUMPKIN) || head.is(Items.JACK_O_LANTERN)) {
            zombie.setItemSlot(EquipmentSlot.HEAD, ItemStack.EMPTY);
        }

        mind.runner = random.nextDouble() < DeadAirConfig.RUNNER_CHANCE.get();

        if (isNatural(spawnReason)) {
            boolean sheltered = !level.canSeeSky(zombie.blockPosition());
            double chance = sheltered
                    ? DeadAirConfig.SLEEPER_CHANCE_SHELTERED.get()
                    : DeadAirConfig.SLEEPER_CHANCE_OPEN.get();
            mind.dormant = random.nextDouble() < chance;
        }
    }

    private static boolean isNatural(String spawnReason) {
        return spawnReason.equals(MobSpawnType.NATURAL.name())
                || spawnReason.equals(MobSpawnType.CHUNK_GENERATION.name())
                || spawnReason.equals(MobSpawnType.STRUCTURE.name());
    }

    public static void save(Mob mob, ZombieMind mind) {
        CompoundTag t = tag(mob);
        t.putBoolean("dormant", mind.dormant);
        t.putBoolean("runner", mind.runner);
        t.putBoolean("risen", mind.risen);
        if (mind.hordeDay >= 0) {
            t.putLong("horde_day", mind.hordeDay);
        } else {
            t.remove("horde_day");
        }
        if (mind.riseAt > 0) {
            t.putLong("rise_at", mind.riseAt);
        } else {
            t.remove("rise_at");
        }
    }

    private ZombieTraits() {
    }
}
