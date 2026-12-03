package com.deadair.zombie.goal;

import com.deadair.registry.ModSounds;
import com.deadair.zombie.ZombieMind;
import com.deadair.zombie.ZombieSenses;
import com.deadair.zombie.ZombieTraits;
import java.util.EnumSet;
import javax.annotation.Nullable;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.Vec3;

/**
 * Runs alongside everything else (no flags): looking, remembering, groaning, waking, and
 * noticing when the way forward is blocked.
 */
public class SensesGoal extends Goal {
    /** How long a zombie that lost sight of you keeps heading for where you were going. */
    private static final int LOST_TRAIL_MEMORY = 500;

    private final Zombie zombie;
    private final ZombieMind mind;
    private int sightCooldown;

    public SensesGoal(Zombie zombie, ZombieMind mind) {
        this.zombie = zombie;
        this.mind = mind;
        this.sightCooldown = zombie.getRandom().nextInt(4);
        this.setFlags(EnumSet.noneOf(Goal.Flag.class));
    }

    @Override
    public boolean canUse() {
        return zombie.isAlive();
    }

    @Override
    public boolean canContinueToUse() {
        return zombie.isAlive();
    }

    @Override
    public boolean isInterruptable() {
        return false;
    }

    @Override
    public void tick() {
        // Ticked every other game tick.
        long now = zombie.level().getGameTime();
        if (mind.riseAt > 0) {
            if (now >= mind.riseAt || zombie.hurtTime > 0) {
                rise(now);
            }
            return;
        }
        if (mind.dormant) {
            tickDormant();
        } else {
            tickAwake(now);
            if (now >= mind.nextGroanAt && !zombie.isSilent()) {
                ZombieSenses.groan(zombie, mind, now);
            }
        }
        ZombieSenses.updateSpeed(zombie, mind, now);
        trackStuck(now);
    }

    private void rise(long now) {
        mind.riseAt = 0;
        mind.dormant = false;
        ZombieTraits.save(zombie, mind);
        zombie.setXRot(0.0F);
        mind.frenzyUntil = now + 60;
        mind.nextGroanAt = now + 60 + zombie.getRandom().nextInt(60);
        zombie.playSound(ModSounds.ZOMBIE_RISE.get(), 1.5F, 0.9F + zombie.getRandom().nextFloat() * 0.15F);
        if (zombie.level() instanceof ServerLevel level) {
            level.sendParticles(ParticleTypes.POOF, zombie.getX(), zombie.getY() + 0.2, zombie.getZ(),
                    12, 0.35, 0.1, 0.35, 0.01);
        }
    }

    private void tickDormant() {
        // Getting hurt, or anything else giving it a target, wakes it.
        LivingEntity attacker = zombie.getLastHurtByMob();
        if (zombie.hurtTime > 0 || zombie.getTarget() != null) {
            Player cause = attacker instanceof Player p ? p : zombie.getTarget() instanceof Player t ? t : null;
            ZombieSenses.wake(zombie, mind, cause);
            return;
        }
        if (--sightCooldown > 0) {
            return;
        }
        sightCooldown = 2;
        Player nearest = nearestHuntable(5.0);
        if (nearest == null) {
            return;
        }
        double distance = zombie.distanceTo(nearest);
        double wakeAt = nearest.isDiscrete() ? 1.25 : nearest.isSprinting() ? 4.5 : 2.75;
        if (distance <= wakeAt) {
            ZombieSenses.wake(zombie, mind, nearest);
        }
    }

    private void tickAwake(long now) {
        LivingEntity target = zombie.getTarget();
        if (target instanceof Player player) {
            if (ZombieSenses.canSee(zombie, player)) {
                remember(player, now);
            }
            mind.lastTarget = player;
            return;
        }
        if (target == null && mind.lastTarget != null) {
            onLostTarget(now);
        }
        if (target == null) {
            if (--sightCooldown > 0) {
                return;
            }
            sightCooldown = 3;
            Player seen = ZombieSenses.findVisiblePlayer(zombie);
            if (seen != null) {
                mind.pendingTarget = seen;
                remember(seen, now);
                ZombieSenses.cryOut(zombie, mind, seen, now);
            }
        }
    }

    private void remember(Player player, long now) {
        Vec3 pos = player.position();
        if (mind.lastSeenPos != null) {
            long dt = now - mind.lastSeenAt;
            if (dt > 0 && dt <= 20) {
                Vec3 velocity = pos.subtract(mind.lastSeenPos).scale(1.0 / dt);
                mind.lastSeenVelocity = mind.lastSeenVelocity.scale(0.5).add(velocity.scale(0.5));
            } else if (dt > 20) {
                mind.lastSeenVelocity = Vec3.ZERO;
            }
        }
        mind.lastSeenPos = pos;
        mind.lastSeenAt = now;
    }

    /** It lost you. It goes where it thinks you were heading. */
    private void onLostTarget(long now) {
        LivingEntity lost = mind.lastTarget;
        mind.lastTarget = null;
        if (lost == null || !lost.isAlive() || mind.lastSeenPos == null || now - mind.lastSeenAt > 400) {
            return;
        }
        Vec3 heading = new Vec3(mind.lastSeenVelocity.x, 0.0, mind.lastSeenVelocity.z).scale(40.0);
        if (heading.length() > 10.0) {
            heading = heading.normalize().scale(10.0);
        }
        mind.investigate(mind.lastSeenPos.add(heading), now, LOST_TRAIL_MEMORY, 20.0F);
    }

    @Nullable
    private Player nearestHuntable(double range) {
        Player best = null;
        double bestDistance = range * range;
        for (Player player : zombie.level().players()) {
            double d = zombie.distanceToSqr(player);
            if (d < bestDistance && ZombieSenses.isHuntable(zombie, player)) {
                best = player;
                bestDistance = d;
            }
        }
        return best;
    }

    /** Counts how long it has been pressing toward something without getting anywhere. */
    private void trackStuck(long now) {
        Vec3 goal = BreakBarricadeGoal.goalPos(zombie, mind, now);
        if (mind.dormant || goal == null || zombie.position().distanceToSqr(goal) < 2.5 * 2.5) {
            mind.stuckTicks = 0;
            mind.stuckAnchor = zombie.position();
            return;
        }
        if (zombie.position().distanceToSqr(mind.stuckAnchor) > 0.8 * 0.8) {
            mind.stuckAnchor = zombie.position();
            mind.stuckTicks = 0;
        } else {
            mind.stuckTicks += 2;
        }
    }
}
