package com.deadair.zombie.goal;

import com.deadair.zombie.ZombieMind;
import java.util.EnumSet;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.monster.Zombie;

/**
 * A sleeper: it stands where it is, head hanging, until something wakes it.
 */
public class DormantGoal extends Goal {
    private final Zombie zombie;
    private final ZombieMind mind;

    public DormantGoal(Zombie zombie, ZombieMind mind) {
        this.zombie = zombie;
        this.mind = mind;
        this.setFlags(EnumSet.of(Goal.Flag.MOVE, Goal.Flag.LOOK, Goal.Flag.JUMP));
    }

    @Override
    public boolean canUse() {
        return mind.dormant;
    }

    @Override
    public boolean canContinueToUse() {
        return mind.dormant;
    }

    @Override
    public boolean isInterruptable() {
        return false;
    }

    @Override
    public boolean requiresUpdateEveryTick() {
        return true;
    }

    @Override
    public void start() {
        zombie.getNavigation().stop();
        zombie.setAggressive(false);
    }

    @Override
    public void tick() {
        zombie.getNavigation().stop();
        zombie.setXRot(mind.dormantPitch);
        // Every so often the head drifts a little, like something breathing that shouldn't be.
        if (zombie.getRandom().nextInt(160) == 0) {
            float drift = (zombie.getRandom().nextFloat() - 0.5F) * 20.0F;
            zombie.setYHeadRot(zombie.yBodyRot + drift);
        }
    }

    @Override
    public void stop() {
        zombie.setXRot(0.0F);
    }
}
