package com.deadair.zombie.goal;

import com.deadair.zombie.ZombieMind;
import java.util.EnumSet;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.util.LandRandomPos;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.phys.Vec3;

/**
 * Something made a noise, or someone was last seen heading this way. The zombie goes to look,
 * stands there for a while, then searches the area before losing interest.
 */
public class InvestigateGoal extends Goal {
    private enum Phase { TRAVEL, LINGER }

    /** Ticks it keeps trying to find a way to the sound before searching where it stands instead. */
    private static final int PATH_PATIENCE = 60;

    private final Zombie zombie;
    private final ZombieMind mind;
    private Vec3 dest = Vec3.ZERO;
    private double travelSpeed = 1.0;
    private boolean pathed;
    private long travelStarted;
    private long nextPathAttempt;
    private Phase phase = Phase.TRAVEL;
    private long setAt;
    private long lingerUntil;
    private long nextLook;
    private int searches;
    private boolean finished;

    public InvestigateGoal(Zombie zombie, ZombieMind mind) {
        this.zombie = zombie;
        this.mind = mind;
        this.setFlags(EnumSet.of(Goal.Flag.MOVE, Goal.Flag.LOOK));
    }

    private long now() {
        return zombie.level().getGameTime();
    }

    @Override
    public boolean canUse() {
        return !mind.dormant && zombie.getTarget() == null && mind.hasInvestigation(now());
    }

    @Override
    public boolean canContinueToUse() {
        return !finished && !mind.dormant && zombie.getTarget() == null && mind.hasInvestigation(now());
    }

    @Override
    public void start() {
        finished = false;
        searches = 1 + zombie.getRandom().nextInt(2);
        setAt = mind.investigateSetAt;
        travelTo(mind.investigatePos, 1.0);
    }

    @Override
    public void stop() {
        zombie.getNavigation().stop();
    }

    private void travelTo(Vec3 target, double speed) {
        dest = target;
        travelSpeed = speed;
        phase = Phase.TRAVEL;
        travelStarted = now();
        nextPathAttempt = travelStarted + 8;
        pathed = zombie.getNavigation().moveTo(target.x, target.y, target.z, speed);
    }

    @Override
    public void tick() {
        long now = now();
        if (mind.investigateSetAt != setAt && mind.investigatePos != null) {
            // Something new to go and look at.
            setAt = mind.investigateSetAt;
            travelTo(mind.investigatePos, 1.0);
            return;
        }
        RandomSource random = zombie.getRandom();
        if (phase == Phase.TRAVEL) {
            boolean arrived = zombie.position().distanceToSqr(dest) < 2.0 * 2.0;
            if (!arrived && !pathed && now - travelStarted < PATH_PATIENCE) {
                // No path yet. Paths can't be planned in mid-air (a jump, a fall, a fresh spawn), so
                // it keeps trying for a moment rather than giving up on the sound where it stands.
                if (now >= nextPathAttempt) {
                    nextPathAttempt = now + 8;
                    pathed = zombie.getNavigation().moveTo(dest.x, dest.y, dest.z, travelSpeed);
                }
                return;
            }
            if (arrived || zombie.getNavigation().isDone()) {
                zombie.getNavigation().stop();
                phase = Phase.LINGER;
                lingerUntil = now + 40 + random.nextInt(70);
                nextLook = now;
            }
            return;
        }
        if (now >= nextLook) {
            nextLook = now + 20 + random.nextInt(30);
            double angle = random.nextDouble() * Math.PI * 2.0;
            zombie.getLookControl().setLookAt(
                    zombie.getX() + Math.cos(angle) * 6.0,
                    zombie.getEyeY() + (random.nextDouble() - 0.6) * 2.0,
                    zombie.getZ() + Math.sin(angle) * 6.0);
        }
        if (now >= lingerUntil) {
            if (searches-- > 0) {
                Vec3 next = LandRandomPos.getPos(zombie, 6, 2);
                if (next != null) {
                    travelTo(next, 0.8);
                    return;
                }
            }
            mind.clearInvestigation();
            finished = true;
        }
    }
}
