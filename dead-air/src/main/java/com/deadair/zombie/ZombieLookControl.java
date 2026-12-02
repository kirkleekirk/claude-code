package com.deadair.zombie;

import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.control.LookControl;

/**
 * Vanilla look control snaps every mob's head level each tick. Sleepers keep theirs hanging.
 */
public class ZombieLookControl extends LookControl {
    private final ZombieMind mind;

    public ZombieLookControl(Mob mob, ZombieMind mind) {
        super(mob);
        this.mind = mind;
    }

    @Override
    protected boolean resetXRotOnTick() {
        return !mind.dormant;
    }
}
