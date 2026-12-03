package com.deadair.zombie.goal;

import com.deadair.DeadAirConfig;
import com.deadair.zombie.ZombieMind;
import com.deadair.zombie.ZombieSenses;
import java.util.EnumSet;
import javax.annotation.Nullable;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.player.Player;

/**
 * Replaces vanilla's "nearest player within 35 blocks" targeting. A zombie only hunts a player it
 * has actually seen (or that hurt it, or woke it), and it gives up a few seconds after losing
 * sight, at which point {@link SensesGoal} sends it after where the player was heading.
 */
public class HuntTargetGoal extends Goal {
    private final Zombie zombie;
    private final ZombieMind mind;
    @Nullable
    private Player target;

    public HuntTargetGoal(Zombie zombie, ZombieMind mind) {
        this.zombie = zombie;
        this.mind = mind;
        this.setFlags(EnumSet.of(Goal.Flag.TARGET));
    }

    @Override
    public boolean canUse() {
        Player pending = mind.pendingTarget;
        mind.pendingTarget = null;
        if (pending == null || mind.dormant || pending.level() != zombie.level()
                || !ZombieSenses.isHuntable(zombie, pending)) {
            return false;
        }
        target = pending;
        return true;
    }

    @Override
    public void start() {
        zombie.setTarget(target);
        if (target != null) {
            mind.lastSeenAt = zombie.level().getGameTime();
            mind.lastSeenPos = target.position();
        }
        mind.clearInvestigation();
    }

    @Override
    public boolean canContinueToUse() {
        LivingEntity current = zombie.getTarget();
        if (current == null || current != target || mind.dormant || !ZombieSenses.isHuntable(zombie, target)) {
            return false;
        }
        double follow = Math.max(zombie.getAttributeValue(Attributes.FOLLOW_RANGE), DeadAirConfig.SIGHT_RANGE.get() * 1.5);
        if (zombie.distanceToSqr(target) > follow * follow) {
            return false;
        }
        long unseen = zombie.level().getGameTime() - mind.lastSeenAt;
        return unseen <= memoryTicks();
    }

    private int memoryTicks() {
        if (mind.isHorde(zombie.level())) {
            return 240;
        }
        return mind.runner ? 160 : 110;
    }

    @Override
    public void stop() {
        if (zombie.getTarget() == target) {
            zombie.setTarget(null);
        }
        target = null;
    }
}
