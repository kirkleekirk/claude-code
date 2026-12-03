package com.deadair.zombie;

import javax.annotation.Nullable;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;

/**
 * Everything one zombie "knows". Traits (dormant, runner, horde, risen) are mirrored to the
 * entity's NBT by {@link ZombieTraits}; the rest is short-term memory and is allowed to be lost
 * when the chunk unloads. Only server-side zombies have a mind.
 */
public final class ZombieMind {
    // --- traits (persisted) ---
    /** Sleepers stand still, silent and head-down until something wakes them. */
    public boolean dormant;
    /** Runners sprint when they chase you in the dark. */
    public boolean runner;
    /** A player's body that got back up. */
    public boolean risen;
    /** The in-game day of the horde this zombie belongs to, or -1. */
    public long hordeDay = -1;
    /** A fresh corpse stays down until this game time, then gets up. 0 when not rising. */
    public long riseAt;

    // --- short-term memory ---
    public float dormantPitch;
    @Nullable
    public Vec3 investigatePos;
    public long investigateUntil;
    public long investigateSetAt;
    public float investigateStrength;

    /** Set when something should become this zombie's target on its next targeting pass. */
    @Nullable
    public Player pendingTarget;
    @Nullable
    public LivingEntity lastTarget;
    @Nullable
    public Vec3 lastSeenPos;
    public Vec3 lastSeenVelocity = Vec3.ZERO;
    public long lastSeenAt;

    public long nextGroanAt;
    public long alertCooldownUntil;
    /** Until this game time the zombie moves at runner speed regardless of light (waking lunge). */
    public long frenzyUntil;

    public Vec3 stuckAnchor = Vec3.ZERO;
    public int stuckTicks;

    public static ZombieMind attach(MindHolder holder) {
        ZombieMind mind = new ZombieMind();
        holder.deadair$setMind(mind);
        return mind;
    }

    @Nullable
    public static ZombieMind get(@Nullable Entity entity) {
        return entity instanceof MindHolder holder ? holder.deadair$getMind() : null;
    }

    public void investigate(Vec3 pos, long now, int memoryTicks, float strength) {
        this.investigatePos = pos;
        this.investigateSetAt = now;
        this.investigateUntil = now + memoryTicks;
        this.investigateStrength = strength;
    }

    public boolean hasInvestigation(long now) {
        return investigatePos != null && now < investigateUntil;
    }

    public void clearInvestigation() {
        investigatePos = null;
        investigateStrength = 0;
    }

    public boolean isRising(long now) {
        return riseAt > 0 && now < riseAt;
    }

    public boolean isHorde(Level level) {
        return hordeDay >= 0 && hordeDay == level.getDayTime() / 24000L && level.isNight();
    }
}
