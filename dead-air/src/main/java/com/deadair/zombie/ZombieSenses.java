package com.deadair.zombie;

import com.deadair.DeadAirConfig;
import com.deadair.mixin.MobAccessor;
import com.deadair.registry.ModSounds;
import java.util.UUID;
import javax.annotation.Nullable;
import net.minecraft.core.BlockPos;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.util.Mth;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.LightLayer;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;

/**
 * How the dead see, call out, wake up and move.
 */
public final class ZombieSenses {
    /** Within this distance a zombie notices you no matter where it's facing. */
    public static final double CLOSE_SENSE = 2.0;

    private static final UUID SLUGGISH_ID = UUID.fromString("6a1c3f0e-2b5d-4c41-9a51-6f0c0d2a7e11");
    private static final UUID FRENZY_ID = UUID.fromString("9e2d7b44-81f3-4f0a-b6a2-3c5e8d1f0a22");

    public static boolean isHuntable(Mob mob, Player player) {
        return player.isAlive() && !player.isSpectator() && !player.isCreative()
                && mob.canAttack(player) && !mob.isAlliedTo(player);
    }

    /** The nearest player this zombie can actually see right now, or null. */
    @Nullable
    public static Player findVisiblePlayer(Zombie zombie) {
        double maxRange = DeadAirConfig.SIGHT_RANGE.get() * 1.5;
        Player best = null;
        double bestDistance = Double.MAX_VALUE;
        for (Player player : zombie.level().players()) {
            if (!isHuntable(zombie, player)) {
                continue;
            }
            double distance = zombie.distanceTo(player);
            if (distance > maxRange || distance >= bestDistance) {
                continue;
            }
            if (distance > CLOSE_SENSE) {
                if (distance > detectionRange(zombie, player)) {
                    continue;
                }
                if (distance > 4.0 && !inFieldOfView(zombie, player)) {
                    continue;
                }
            }
            if (!canSee(zombie, player)) {
                continue;
            }
            best = player;
            bestDistance = distance;
        }
        return best;
    }

    /**
     * Line of sight that, unlike vanilla's, passes through glass, panes and bars: they can see
     * you through a window.
     */
    public static boolean canSee(Mob mob, Entity target) {
        if (target.level() != mob.level()) {
            return false;
        }
        Vec3 from = mob.getEyePosition();
        Vec3 to = target.getEyePosition();
        if (from.distanceToSqr(to) > 128.0 * 128.0) {
            return false;
        }
        return mob.level().clip(new ClipContext(from, to, ClipContext.Block.VISUAL, ClipContext.Fluid.NONE, mob))
                .getType() == HitResult.Type.MISS;
    }

    /** How far away this zombie could pick this player out, given light and posture. */
    public static double detectionRange(Mob zombie, Player player) {
        Level level = zombie.level();
        BlockPos eye = BlockPos.containing(player.getEyePosition());
        int light = level.getMaxLocalRawBrightness(eye);
        double factor = 0.3 + 0.7 * (light / 15.0);
        if (level.getBrightness(LightLayer.BLOCK, eye) >= 10
                && level.getMaxLocalRawBrightness(BlockPos.containing(zombie.getEyePosition())) <= 7) {
            // Seen from the dark, a lit figure stands out from a long way off.
            factor = 1.35;
        }
        double range = DeadAirConfig.SIGHT_RANGE.get() * factor * player.getVisibilityPercent(zombie);
        if (player.isDiscrete()) {
            range *= 0.75;
        }
        if (player.isSprinting()) {
            range *= 1.15;
        }
        return range;
    }

    public static boolean inFieldOfView(Mob mob, Entity entity) {
        double fov = DeadAirConfig.FIELD_OF_VIEW.get();
        if (fov >= 359.0) {
            return true;
        }
        double dx = entity.getX() - mob.getX();
        double dz = entity.getZ() - mob.getZ();
        double length = Math.sqrt(dx * dx + dz * dz);
        if (length < 1.0E-4) {
            return true;
        }
        float yaw = mob.getYHeadRot() * Mth.DEG_TO_RAD;
        double lookX = -Mth.sin(yaw);
        double lookZ = Mth.cos(yaw);
        double cos = (lookX * dx + lookZ * dz) / length;
        return cos >= Math.cos(Math.toRadians(fov / 2.0));
    }

    /** A sleeper wakes: the head snaps up, it makes a sound, and it lunges. */
    public static void wake(Zombie zombie, ZombieMind mind, @Nullable Player cause) {
        if (!mind.dormant || mind.riseAt > 0) {
            // Fresh corpses get up in their own time.
            return;
        }
        mind.dormant = false;
        ZombieTraits.save(zombie, mind);
        long now = zombie.level().getGameTime();
        RandomSource random = zombie.getRandom();
        mind.frenzyUntil = now + 50;
        mind.nextGroanAt = now + 40 + random.nextInt(40);
        zombie.setXRot(0.0F);
        zombie.playSound(ModSounds.ZOMBIE_WAKE.get(), 1.6F, 0.9F + random.nextFloat() * 0.2F);
        if (cause != null) {
            float yaw = (float) (Mth.atan2(cause.getZ() - zombie.getZ(), cause.getX() - zombie.getX()) * Mth.RAD_TO_DEG) - 90.0F;
            zombie.setYRot(yaw);
            zombie.setYBodyRot(yaw);
            zombie.setYHeadRot(yaw);
            zombie.getLookControl().setLookAt(cause, 180.0F, 180.0F);
            mind.pendingTarget = cause;
        }
        updateSpeed(zombie, mind, now);
    }

    /** It has seen you. It cries out, and the ones nearby come to look. */
    public static void cryOut(Zombie zombie, ZombieMind mind, Player spotted, long now) {
        if (now < mind.alertCooldownUntil) {
            return;
        }
        RandomSource random = zombie.getRandom();
        mind.alertCooldownUntil = now + 300;
        mind.nextGroanAt = now + 60 + random.nextInt(40);
        zombie.playSound(ModSounds.ZOMBIE_ALERT.get(), 2.0F, 0.9F + random.nextFloat() * 0.15F);

        double radius = DeadAirConfig.ALERT_RADIUS.get();
        if (radius <= 0) {
            return;
        }
        Vec3 where = spotted.position();
        for (Zombie other : zombie.level().getEntitiesOfClass(Zombie.class, zombie.getBoundingBox().inflate(radius), ZombieAI::isAffected)) {
            if (other == zombie || other.getTarget() != null) {
                continue;
            }
            ZombieMind otherMind = ZombieMind.get(other);
            if (otherMind == null) {
                continue;
            }
            double distance = other.distanceTo(zombie);
            if (distance > radius) {
                continue;
            }
            if (otherMind.dormant) {
                if (distance > radius * 0.5) {
                    continue;
                }
                wake(other, otherMind, null);
            }
            RandomSource r = other.getRandom();
            Vec3 guess = where.add((r.nextDouble() - 0.5) * 4.0, 0.0, (r.nextDouble() - 0.5) * 4.0);
            otherMind.investigate(guess, now, 400, (float) (radius - distance));
        }
    }

    /** The zombie's own ambient sound, deeper and rarer than vanilla. Horde members carry much further. */
    public static void groan(Zombie zombie, ZombieMind mind, long now) {
        RandomSource random = zombie.getRandom();
        boolean horde = mind.isHorde(zombie.level());
        SoundEvent sound = ((MobAccessor) zombie).deadair$getAmbientSound();
        if (sound != null) {
            zombie.playSound(sound, horde ? 4.0F : 1.0F, 0.78F + random.nextFloat() * 0.17F);
        }
        int next;
        if (zombie.getTarget() != null) {
            next = 50 + random.nextInt(70);
        } else if (horde) {
            next = 60 + random.nextInt(100);
        } else {
            next = 220 + random.nextInt(320);
        }
        mind.nextGroanAt = now + next;
    }

    /**
     * Light is the rule: in bright light they shamble, in the dark runners sprint after you.
     */
    public static void updateSpeed(Zombie zombie, ZombieMind mind, long now) {
        AttributeInstance speed = zombie.getAttribute(Attributes.MOVEMENT_SPEED);
        if (speed == null) {
            return;
        }
        boolean dark = zombie.level().getMaxLocalRawBrightness(zombie.blockPosition()) <= 7;
        boolean frenzy = now < mind.frenzyUntil || (mind.runner && dark && zombie.getTarget() != null);
        boolean sluggish = !dark && !frenzy && !mind.dormant;
        setModifier(speed, SLUGGISH_ID, "Dead Air daylight sluggishness",
                sluggish ? -DeadAirConfig.DAYLIGHT_SLOWDOWN.get() : 0.0);
        setModifier(speed, FRENZY_ID, "Dead Air frenzy",
                frenzy ? DeadAirConfig.RUNNER_SPEED_BONUS.get() : 0.0);
    }

    private static void setModifier(AttributeInstance attribute, UUID id, String name, double amount) {
        AttributeModifier current = attribute.getModifier(id);
        if (current != null && current.getAmount() == amount) {
            return;
        }
        if (current != null) {
            attribute.removeModifier(id);
        }
        if (amount != 0.0) {
            attribute.addTransientModifier(new AttributeModifier(id, name, amount, AttributeModifier.Operation.MULTIPLY_TOTAL));
        }
    }

    private ZombieSenses() {
    }
}
