package com.deadair.zombie;

import com.deadair.DeadAir;
import com.deadair.DeadAirConfig;
import com.deadair.noise.NoiseSystem;
import it.unimi.dsi.fastutil.longs.Long2ObjectMap;
import it.unimi.dsi.fastutil.longs.Long2ObjectOpenHashMap;
import it.unimi.dsi.fastutil.objects.ObjectIterator;
import java.util.Map;
import java.util.WeakHashMap;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.level.LevelAccessor;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.event.level.BlockEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Damage dealt to barricades, shared between every zombie working on the same block, so a crowd
 * gets through far faster than one. Damage fades if they leave it alone for a while.
 */
@Mod.EventBusSubscriber(modid = DeadAir.MOD_ID)
public final class BarricadeTracker {
    /** Work added per blow, in ticks: a blow lands roughly this often. */
    private static final float WORK_PER_BLOW = 16.0F;
    private static final long FORGET_AFTER = 600L;

    private static final class Damage {
        BlockState state;
        float work;
        long lastHit;
        int breakerId;
    }

    private static final Map<LevelAccessor, Long2ObjectMap<Damage>> DAMAGE = new WeakHashMap<>();

    public static void strike(ServerLevel level, Zombie zombie, BlockPos pos, BlockState state, boolean breakable) {
        RandomSource random = zombie.getRandom();
        SoundType type = state.getSoundType(level, pos, zombie);
        Vec3 center = Vec3.atCenterOf(pos);
        // The racket carries: others nearby come to see what it's found.
        NoiseSystem.emit(level, center, 10.0, zombie);

        if (!breakable) {
            boolean metal = isMetal(type);
            level.playSound(null, pos,
                    metal ? SoundEvents.ZOMBIE_ATTACK_IRON_DOOR : SoundEvents.ZOMBIE_ATTACK_WOODEN_DOOR,
                    SoundSource.HOSTILE,
                    metal ? 0.6F : 0.9F,
                    metal ? 0.7F + random.nextFloat() * 0.1F : 0.5F + random.nextFloat() * 0.12F);
            return;
        }

        long now = level.getGameTime();
        Long2ObjectMap<Damage> map = DAMAGE.computeIfAbsent(level, l -> new Long2ObjectOpenHashMap<>());
        long key = pos.asLong();
        Damage damage = map.get(key);
        if (damage == null || damage.state != state || now - damage.lastHit > FORGET_AFTER) {
            if (damage != null) {
                level.destroyBlockProgress(damage.breakerId, pos, -1);
            }
            damage = new Damage();
            damage.state = state;
            damage.breakerId = zombie.getId();
            map.put(key, damage);
        }
        damage.work += WORK_PER_BLOW;
        damage.lastHit = now;

        boolean wood = isWood(type);
        if (wood) {
            level.playSound(null, pos, SoundEvents.ZOMBIE_ATTACK_WOODEN_DOOR, SoundSource.HOSTILE,
                    1.0F, 0.85F + random.nextFloat() * 0.2F);
        } else {
            level.playSound(null, pos, type.getHitSound(), SoundSource.HOSTILE, 1.0F, type.getPitch() * 0.8F);
        }

        float required = requiredWork(level, pos, state);
        if (damage.work >= required) {
            map.remove(key);
            level.destroyBlockProgress(damage.breakerId, pos, -1);
            if (wood) {
                level.levelEvent(1021, pos, 0); // the crash of a door giving way
            }
            level.destroyBlock(pos, false, zombie);
        } else {
            level.destroyBlockProgress(damage.breakerId, pos, Math.min(9, (int) (damage.work / required * 10.0F)));
        }
        if (map.size() > 32) {
            purge(level, map, now);
        }
    }

    /** How much work it takes to get through a block: harder blocks and harder difficulties take longer. */
    public static float requiredWork(ServerLevel level, BlockPos pos, BlockState state) {
        float hardness = Math.max(0.2F, state.getDestroySpeed(level, pos));
        double difficulty = switch (level.getDifficulty()) {
            case PEACEFUL, EASY -> 1.6;
            case HARD -> 0.7;
            default -> 1.0;
        };
        return (float) Mth.clamp(hardness * 100.0 * DeadAirConfig.BARRICADE_TOUGHNESS.get() * difficulty, 30.0, 4000.0);
    }

    /** Current damage on a block, 0..1. */
    public static float progress(ServerLevel level, BlockPos pos) {
        Long2ObjectMap<Damage> map = DAMAGE.get(level);
        Damage damage = map == null ? null : map.get(pos.asLong());
        return damage == null ? 0.0F : damage.work / requiredWork(level, pos, damage.state);
    }

    private static void purge(ServerLevel level, Long2ObjectMap<Damage> map, long now) {
        ObjectIterator<Long2ObjectMap.Entry<Damage>> it = map.long2ObjectEntrySet().iterator();
        while (it.hasNext()) {
            Long2ObjectMap.Entry<Damage> entry = it.next();
            if (now - entry.getValue().lastHit > FORGET_AFTER) {
                level.destroyBlockProgress(entry.getValue().breakerId, BlockPos.of(entry.getLongKey()), -1);
                it.remove();
            }
        }
    }

    private static void forget(LevelAccessor level, BlockPos pos) {
        Long2ObjectMap<Damage> map = DAMAGE.get(level);
        Damage damage = map == null ? null : map.remove(pos.asLong());
        if (damage != null && level instanceof ServerLevel server) {
            server.destroyBlockProgress(damage.breakerId, pos, -1);
        }
    }

    @SubscribeEvent
    public static void onBreak(BlockEvent.BreakEvent event) {
        forget(event.getLevel(), event.getPos());
    }

    @SubscribeEvent
    public static void onPlace(BlockEvent.EntityPlaceEvent event) {
        forget(event.getLevel(), event.getPos());
    }

    private static boolean isWood(SoundType type) {
        return type == SoundType.WOOD || type == SoundType.NETHER_WOOD || type == SoundType.CHERRY_WOOD
                || type == SoundType.BAMBOO_WOOD;
    }

    private static boolean isMetal(SoundType type) {
        return type == SoundType.METAL || type == SoundType.NETHERITE_BLOCK || type == SoundType.COPPER
                || type == SoundType.ANVIL || type == SoundType.CHAIN;
    }

    private BarricadeTracker() {
    }
}
