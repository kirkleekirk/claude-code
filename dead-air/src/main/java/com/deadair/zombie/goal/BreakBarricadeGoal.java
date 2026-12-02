package com.deadair.zombie.goal;

import com.deadair.DeadAirConfig;
import com.deadair.registry.ModTags;
import com.deadair.zombie.BarricadeTracker;
import com.deadair.zombie.ZombieMind;
import java.util.EnumSet;
import javax.annotation.Nullable;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.common.ForgeHooks;

/**
 * When a zombie is pressing toward something and can't get there, it goes through whatever is
 * in the way. Wood and glass give, eventually. Stone and iron don't, but if it knows you're
 * right behind them it will beat on them anyway.
 */
public class BreakBarricadeGoal extends Goal {
    private static final int STUCK_THRESHOLD = 30;

    private final Zombie zombie;
    private final ZombieMind mind;
    @Nullable
    private BlockPos blockPos;
    private boolean breakable;
    private long giveUpAt;
    private long nextBlow;
    private long cooldownUntil;

    public BreakBarricadeGoal(Zombie zombie, ZombieMind mind) {
        this.zombie = zombie;
        this.mind = mind;
        this.setFlags(EnumSet.of(Goal.Flag.MOVE, Goal.Flag.LOOK));
    }

    /** Where this zombie is trying to get to: its prey, or the thing it's investigating. */
    @Nullable
    public static Vec3 goalPos(Zombie zombie, ZombieMind mind, long now) {
        LivingEntity target = zombie.getTarget();
        if (target != null && target.isAlive()) {
            return target.position();
        }
        if (mind.hasInvestigation(now)) {
            return mind.investigatePos;
        }
        return null;
    }

    @Override
    public boolean canUse() {
        if (!DeadAirConfig.BREAK_BARRICADES.get() || mind.dormant || mind.stuckTicks < STUCK_THRESHOLD) {
            return false;
        }
        long now = zombie.level().getGameTime();
        if (now < cooldownUntil) {
            return false;
        }
        Vec3 goal = goalPos(zombie, mind, now);
        return goal != null && zombie.level() instanceof ServerLevel level && choose(level, goal, now);
    }

    private boolean choose(ServerLevel level, Vec3 goal, long now) {
        double gx = goal.x - zombie.getX();
        double gz = goal.z - zombie.getZ();
        double length = Math.sqrt(gx * gx + gz * gz);
        if (length < 0.5) {
            return false;
        }
        gx /= length;
        gz /= length;

        BlockPos feet = zombie.blockPosition();
        BlockPos best = null;
        double bestScore = Double.MAX_VALUE;
        for (int dx = -2; dx <= 2; dx++) {
            for (int dz = -2; dz <= 2; dz++) {
                if (dx == 0 && dz == 0) {
                    continue;
                }
                double bx = dx + 0.5 - (zombie.getX() - feet.getX());
                double bz = dz + 0.5 - (zombie.getZ() - feet.getZ());
                double blen = Math.sqrt(bx * bx + bz * bz);
                if ((bx * gx + bz * gz) / blen < 0.35) {
                    continue; // not in the way
                }
                for (int dy = 0; dy <= 1; dy++) {
                    BlockPos pos = feet.offset(dx, dy, dz);
                    BlockState state = level.getBlockState(pos);
                    if (!isBarricade(level, pos, state)) {
                        continue;
                    }
                    double score = Vec3.atCenterOf(pos).distanceTo(goal) + blen * 0.75 + dy * 0.1;
                    if (score < bestScore) {
                        best = pos;
                        bestScore = score;
                    }
                }
            }
        }

        if (best != null && ForgeHooks.canEntityDestroy(level, best, zombie)) {
            blockPos = best;
            breakable = true;
            return true;
        }
        if (!preyIsClose(goal, now)) {
            return false;
        }
        if (best != null) {
            // Can't break it here (mob griefing is off, or it's protected), but it can still beat on it.
            blockPos = best;
            breakable = false;
            return true;
        }
        BlockPos wall = wallInTheWay(level, feet, gx, gz);
        if (wall != null) {
            blockPos = wall;
            breakable = false;
            return true;
        }
        return false;
    }

    public static boolean isBarricade(Level level, BlockPos pos, BlockState state) {
        if (!state.is(ModTags.BARRICADE_BREAKABLE) || state.getDestroySpeed(level, pos) < 0.0F) {
            return false;
        }
        if (state.hasProperty(BlockStateProperties.OPEN) && state.getValue(BlockStateProperties.OPEN)) {
            return false;
        }
        return !state.getCollisionShape(level, pos).isEmpty();
    }

    /** It only pounds on walls it has reason to: its prey is right behind them. */
    private boolean preyIsClose(Vec3 goal, long now) {
        double horizontal = Math.sqrt(Math.pow(goal.x - zombie.getX(), 2) + Math.pow(goal.z - zombie.getZ(), 2));
        if (Math.abs(goal.y - zombie.getY()) > 2.5) {
            return false;
        }
        if (zombie.getTarget() instanceof Player) {
            return horizontal <= 10.0;
        }
        return horizontal <= 7.0 && now - mind.investigateSetAt < 160;
    }

    /** The solid block straight ahead, if it's a wall (open space behind it) rather than a hillside. */
    @Nullable
    private static BlockPos wallInTheWay(ServerLevel level, BlockPos feet, double gx, double gz) {
        Direction dir = Direction.getNearest(gx, 0.0, gz);
        for (int dy = 0; dy <= 1; dy++) {
            BlockPos pos = feet.relative(dir).above(dy);
            BlockState state = level.getBlockState(pos);
            if (state.getCollisionShape(level, pos).isEmpty()) {
                continue;
            }
            BlockPos behind = pos.relative(dir);
            if (isOpen(level, behind) || isOpen(level, behind.relative(dir))) {
                return pos;
            }
        }
        return null;
    }

    private static boolean isOpen(ServerLevel level, BlockPos pos) {
        return level.getBlockState(pos).getCollisionShape(level, pos).isEmpty();
    }

    @Override
    public void start() {
        long now = zombie.level().getGameTime();
        giveUpAt = now + (breakable ? 1400 : 200 + zombie.getRandom().nextInt(200));
        nextBlow = now + 4 + zombie.getRandom().nextInt(10);
        zombie.setAggressive(true);
    }

    @Override
    public boolean canContinueToUse() {
        if (blockPos == null || mind.dormant || !(zombie.level() instanceof ServerLevel level)) {
            return false;
        }
        long now = level.getGameTime();
        if (now > giveUpAt || goalPos(zombie, mind, now) == null) {
            return false;
        }
        LivingEntity target = zombie.getTarget();
        if (target != null && zombie.distanceToSqr(target) < 2.2 * 2.2 && zombie.getSensing().hasLineOfSight(target)) {
            return false; // close enough to grab: fight instead
        }
        BlockState state = level.getBlockState(blockPos);
        if (breakable ? !isBarricade(level, blockPos, state) : state.getCollisionShape(level, blockPos).isEmpty()) {
            return false; // it gave way, or someone opened it
        }
        return zombie.distanceToSqr(Vec3.atCenterOf(blockPos)) < 4.5 * 4.5;
    }

    @Override
    public boolean requiresUpdateEveryTick() {
        return true;
    }

    @Override
    public void tick() {
        if (blockPos == null || !(zombie.level() instanceof ServerLevel level)) {
            return;
        }
        Vec3 center = Vec3.atCenterOf(blockPos);
        zombie.getLookControl().setLookAt(center.x, center.y, center.z, 30.0F, 30.0F);
        double dx = center.x - zombie.getX();
        double dz = center.z - zombie.getZ();
        if (dx * dx + dz * dz > 1.75 * 1.75) {
            if (zombie.getNavigation().isDone()) {
                zombie.getNavigation().moveTo(center.x, blockPos.getY(), center.z, 1.0);
            }
            return;
        }
        zombie.getNavigation().stop();
        long now = level.getGameTime();
        if (now < nextBlow) {
            return;
        }
        nextBlow = now + (breakable ? 14 + zombie.getRandom().nextInt(8) : 18 + zombie.getRandom().nextInt(16));
        zombie.swing(InteractionHand.MAIN_HAND);
        BarricadeTracker.strike(level, zombie, blockPos, level.getBlockState(blockPos), breakable);
    }

    @Override
    public void stop() {
        if (blockPos != null && !breakable) {
            cooldownUntil = zombie.level().getGameTime() + 100 + zombie.getRandom().nextInt(200);
        }
        blockPos = null;
        mind.stuckTicks = 0;
        zombie.setAggressive(false);
    }
}
