package com.deadair.world;

import java.util.function.Consumer;
import javax.annotation.Nullable;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.SpawnPlacements;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.NaturalSpawner;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.common.Tags;
import net.minecraftforge.event.ForgeEventFactory;

public final class SpawnUtil {

    /** A player the director should be working on: alive, in survival or adventure, in the overworld. */
    public static boolean isEligible(ServerPlayer player) {
        return player.isAlive() && !player.isSpectator() && !player.isCreative()
                && player.level().dimension() == Level.OVERWORLD;
    }

    /** A point on the surface a given distance away from a position, in a given direction. */
    @Nullable
    public static BlockPos surfaceAt(ServerLevel level, Vec3 from, double angle, double distance) {
        int x = Mth.floor(from.x + Math.cos(angle) * distance);
        int z = Mth.floor(from.z + Math.sin(angle) * distance);
        BlockPos column = new BlockPos(x, Mth.floor(from.y), z);
        if (!level.isPositionEntityTicking(column) || !level.getWorldBorder().isWithinBounds(column)) {
            return null;
        }
        int y = level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x, z);
        BlockPos pos = new BlockPos(x, y, z);
        if (!NaturalSpawner.isSpawnPositionOk(SpawnPlacements.Type.ON_GROUND, level, pos, EntityType.ZOMBIE)) {
            return null;
        }
        return pos;
    }

    /** Whether a player could see a zombie standing at this spot. */
    public static boolean visibleFrom(ServerPlayer player, BlockPos pos) {
        Vec3 eye = player.getEyePosition();
        Vec3 head = new Vec3(pos.getX() + 0.5, pos.getY() + 1.6, pos.getZ() + 0.5);
        return player.level().clip(new ClipContext(eye, head, ClipContext.Block.VISUAL, ClipContext.Fluid.NONE, player))
                .getType() == HitResult.Type.MISS;
    }

    /** Spawns a zombie (a husk in the desert). The consumer runs once it has a mind. */
    @Nullable
    public static Zombie spawnZombie(ServerLevel level, BlockPos pos, MobSpawnType reason, @Nullable Consumer<Zombie> setup) {
        EntityType<? extends Zombie> type = level.getBiome(pos).is(Tags.Biomes.IS_DESERT) ? EntityType.HUSK : EntityType.ZOMBIE;
        Zombie zombie = type.create(level);
        if (zombie == null) {
            return null;
        }
        zombie.moveTo(pos.getX() + 0.5, pos.getY(), pos.getZ() + 0.5, level.getRandom().nextFloat() * 360.0F, 0.0F);
        if (!level.noCollision(zombie)) {
            return null;
        }
        ForgeEventFactory.onFinalizeSpawn(zombie, level, level.getCurrentDifficultyAt(pos), reason, null, null);
        if (!level.addFreshEntity(zombie)) {
            return null;
        }
        if (setup != null) {
            setup.accept(zombie);
        }
        return zombie;
    }

    private SpawnUtil() {
    }
}
