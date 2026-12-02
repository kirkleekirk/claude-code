package com.deadair.zombie;

import javax.annotation.Nullable;

/**
 * Mixed into {@link net.minecraft.world.entity.monster.Zombie} so each zombie carries its own mind.
 */
public interface MindHolder {
    @Nullable
    ZombieMind deadair$getMind();

    void deadair$setMind(@Nullable ZombieMind mind);
}
