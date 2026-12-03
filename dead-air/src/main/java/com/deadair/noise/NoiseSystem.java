package com.deadair.noise;

import com.deadair.DeadAir;
import com.deadair.DeadAirConfig;
import com.deadair.zombie.ZombieAI;
import com.deadair.zombie.ZombieMind;
import com.deadair.zombie.ZombieSenses;
import java.util.IdentityHashMap;
import java.util.Map;
import javax.annotation.Nullable;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.BlockTags;
import net.minecraft.tags.GameEventTags;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.gameevent.GameEvent;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.event.VanillaGameEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Rule one: they hear you. Every vanilla game event a player causes (footsteps, doors, mining,
 * eating, arrows landing) is a noise with a radius. Sneaking is silent underfoot and halves
 * everything else; wool and carpet swallow sound; walls muffle it.
 */
@Mod.EventBusSubscriber(modid = DeadAir.MOD_ID)
public final class NoiseSystem {
    /** Noises at least this loud draw them no matter what made them. Quieter ones only count if a player made them. */
    private static final double LOUD = 10.0;

    private static final Map<GameEvent, Double> RADII = new IdentityHashMap<>();

    static {
        RADII.put(GameEvent.STEP, 7.0);
        RADII.put(GameEvent.HIT_GROUND, 8.0);
        RADII.put(GameEvent.SWIM, 6.0);
        RADII.put(GameEvent.SPLASH, 10.0);
        RADII.put(GameEvent.BLOCK_PLACE, 8.0);
        RADII.put(GameEvent.BLOCK_DESTROY, 12.0);
        RADII.put(GameEvent.BLOCK_OPEN, 8.0);
        RADII.put(GameEvent.BLOCK_CLOSE, 8.0);
        RADII.put(GameEvent.BLOCK_CHANGE, 6.0);
        RADII.put(GameEvent.BLOCK_ACTIVATE, 6.0);
        RADII.put(GameEvent.BLOCK_DEACTIVATE, 6.0);
        RADII.put(GameEvent.BLOCK_ATTACH, 5.0);
        RADII.put(GameEvent.BLOCK_DETACH, 5.0);
        RADII.put(GameEvent.CONTAINER_OPEN, 6.0);
        RADII.put(GameEvent.CONTAINER_CLOSE, 6.0);
        RADII.put(GameEvent.EAT, 5.0);
        RADII.put(GameEvent.DRINK, 5.0);
        RADII.put(GameEvent.EQUIP, 4.0);
        RADII.put(GameEvent.FLUID_PICKUP, 6.0);
        RADII.put(GameEvent.FLUID_PLACE, 6.0);
        RADII.put(GameEvent.SHEAR, 6.0);
        RADII.put(GameEvent.ENTITY_PLACE, 6.0);
        RADII.put(GameEvent.ENTITY_DAMAGE, 12.0);
        RADII.put(GameEvent.PROJECTILE_SHOOT, 10.0);
        RADII.put(GameEvent.PROJECTILE_LAND, 12.0);
        RADII.put(GameEvent.PRIME_FUSE, 10.0);
        RADII.put(GameEvent.NOTE_BLOCK_PLAY, 16.0);
        RADII.put(GameEvent.JUKEBOX_PLAY, 32.0);
        RADII.put(GameEvent.EXPLODE, 64.0);
        RADII.put(GameEvent.INSTRUMENT_PLAY, 64.0);
    }

    @SubscribeEvent
    public static void onGameEvent(VanillaGameEvent event) {
        if (!(event.getLevel() instanceof ServerLevel level)) {
            return;
        }
        GameEvent type = event.getVanillaEvent();
        Double base = RADII.get(type);
        if (base == null) {
            return;
        }
        GameEvent.Context context = event.getContext();
        if (context.affectedState() != null && context.affectedState().is(BlockTags.DAMPENS_VIBRATIONS)) {
            return; // wool and carpet
        }
        Entity cause = event.getCause();
        Vec3 pos = event.getEventPosition();
        double radius = base;

        if (type == GameEvent.BLOCK_CHANGE && level.getBlockState(BlockPos.containing(pos)).is(Blocks.BELL)) {
            radius = 48.0; // ringing a bell brings every one of them for miles
        }

        Player player = responsiblePlayer(cause);
        if (player != null) {
            if (player.isSpectator() || player.isCreative()) {
                return;
            }
            if (cause == player) {
                if (player.isSteppingCarefully()) {
                    if (type.is(GameEventTags.IGNORE_VIBRATIONS_SNEAKING)) {
                        return;
                    }
                    radius *= 0.5;
                } else if (type == GameEvent.STEP && player.isSprinting()) {
                    radius *= 1.6;
                }
            }
        } else if (type == GameEvent.ENTITY_DAMAGE && level.getNearestPlayer(pos.x, pos.y, pos.z, 0.75, false) != null) {
            // Something is hurting a player: struggling makes noise.
            radius = base;
        } else if (radius < LOUD || ZombieAI.isAffected(cause) || (cause != null && cause.dampensVibrations())) {
            return;
        }
        emit(level, pos, radius, cause);
    }

    /** The player who made this noise, directly or with something they threw or shot. */
    @Nullable
    private static Player responsiblePlayer(@Nullable Entity cause) {
        if (cause instanceof Player player) {
            return player;
        }
        if (cause instanceof Projectile projectile && projectile.getOwner() instanceof Player owner) {
            // An arrow or a snowball landing is noise where it lands, not where you are.
            return owner;
        }
        if (cause != null && cause.getControllingPassenger() instanceof Player rider) {
            return rider;
        }
        return null;
    }

    /**
     * Makes a noise. Every zombie that can hear it turns toward it, and the idle ones go to
     * look. Sleepers close enough stir.
     *
     * @param source the entity that made it, which won't react to its own noise; may be null
     */
    public static void emit(ServerLevel level, Vec3 pos, double radius, @Nullable Entity source) {
        radius *= DeadAirConfig.HEARING.get();
        if (radius < 1.0) {
            return;
        }
        long now = level.getGameTime();
        Vec3 origin = pos.add(0.0, 0.5, 0.0);
        AABB box = new AABB(pos, pos).inflate(radius);
        for (Zombie zombie : level.getEntitiesOfClass(Zombie.class, box, ZombieAI::isAffected)) {
            if (zombie == source) {
                continue;
            }
            ZombieMind mind = ZombieMind.get(zombie);
            if (mind == null || mind.isRising(now)) {
                continue;
            }
            Vec3 ear = zombie.getEyePosition();
            double distance = ear.distanceTo(origin);
            double heard = radius;
            if (distance > radius * 0.35 && !clearPath(level, pos, origin, ear, zombie)) {
                heard *= 0.6; // walls and floors muffle it
            }
            if (distance > heard) {
                continue;
            }
            if (mind.dormant) {
                if (distance > heard * 0.4 && radius < 24.0) {
                    continue; // sleepers only stir for something close, or something very loud
                }
                ZombieSenses.wake(zombie, mind, null);
            }
            if (zombie.getTarget() != null) {
                continue; // busy
            }
            float strength = (float) (heard - distance);
            if (mind.hasInvestigation(now) && mind.investigateStrength > strength && now - mind.investigateSetAt < 100) {
                continue; // still going after something louder
            }
            // The further away, the vaguer its idea of where the sound came from.
            RandomSource random = zombie.getRandom();
            double error = distance * 0.12;
            Vec3 guess = pos.add((random.nextDouble() - 0.5) * 2.0 * error, 0.0, (random.nextDouble() - 0.5) * 2.0 * error);
            mind.investigate(guess, now, 200 + (int) (distance * 25.0), strength);
            zombie.getLookControl().setLookAt(pos.x, pos.y + 1.0, pos.z);
        }
    }

    /**
     * Whether nothing solid stands between the noise and the listener. It traces from the listener
     * back toward the noise, so the first thing it hits is whatever is in the way. A block's noise
     * starts on that block's top face, so neither the block itself nor whatever sits on top of it
     * (a hopper feeding a jukebox, the rest of a wall an arrow struck) counts as a wall.
     */
    private static boolean clearPath(ServerLevel level, Vec3 pos, Vec3 origin, Vec3 ear, Entity zombie) {
        BlockHitResult hit = level.clip(new ClipContext(ear, origin, ClipContext.Block.COLLIDER, ClipContext.Fluid.NONE, zombie));
        if (hit.getType() == HitResult.Type.MISS) {
            return true;
        }
        BlockPos blocking = hit.getBlockPos();
        return blocking.equals(BlockPos.containing(pos)) || blocking.equals(BlockPos.containing(origin));
    }

    private NoiseSystem() {
    }
}
