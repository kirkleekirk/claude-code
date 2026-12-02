package com.deadair.zombie.goal;

import com.deadair.zombie.ZombieMind;
import java.util.EnumSet;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.monster.Zombie;

/**
 * Holds the target slot while a zombie sleeps, so nothing (villagers, golems) can catch its
 * attention until it is woken.
 */
public class DormantTargetGoal extends Goal {
    private final Zombie zombie;
    private final ZombieMind mind;

    public DormantTargetGoal(Zombie zombie, ZombieMind mind) {
        this.zombie = zombie;
        this.mind = mind;
        this.setFlags(EnumSet.of(Goal.Flag.TARGET));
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
    public void start() {
        zombie.setTarget(null);
    }
}
