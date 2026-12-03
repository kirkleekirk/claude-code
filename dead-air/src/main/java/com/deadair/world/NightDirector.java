package com.deadair.world;

import com.deadair.DeadAir;
import com.deadair.DeadAirConfig;
import com.deadair.registry.ModSounds;
import com.deadair.zombie.ZombieAI;
import com.deadair.zombie.ZombieMind;
import com.deadair.zombie.ZombieTraits;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.network.protocol.game.ClientboundSoundPacket;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.util.RandomSource;
import net.minecraft.world.Difficulty;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.GameRules;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.living.MobSpawnEvent;
import net.minecraftforge.event.entity.player.PlayerSleepInBedEvent;
import net.minecraftforge.event.server.ServerStoppingEvent;
import net.minecraftforge.eventbus.api.Event;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Paces the nights. At dusk the dead can be heard waking up across the land. Some nights a horde
 * comes: first you hear it, from one direction, getting closer; then it arrives. During the day a
 * few stragglers wander in from wherever you aren't looking.
 */
@Mod.EventBusSubscriber(modid = DeadAir.MOD_ID)
public final class NightDirector {
    /** How long before the horde arrives you start to hear it. */
    private static final long TELEGRAPH_TICKS = 700;

    private record Distant(UUID player, long at, double angle, double distance, float volume, float pitch) {
    }

    private static final List<Distant> QUEUE = new ArrayList<>();
    private static final Map<UUID, Double> HORDE_BEARING = new HashMap<>();

    @SubscribeEvent
    public static void onLevelTick(TickEvent.LevelTickEvent event) {
        if (event.phase != TickEvent.Phase.END || !(event.level instanceof ServerLevel level)
                || level.dimension() != Level.OVERWORLD) {
            return;
        }
        long now = level.getGameTime();
        playQueued(level, now);
        if (now % 20 != 0) {
            return;
        }
        long dayTime = level.getDayTime();
        long day = dayTime / 24000L;
        long time = dayTime % 24000L;
        RandomSource random = level.getRandom();
        WorldData data = WorldData.get(level.getServer());
        boolean spawning = canSpawn(level);

        if (time >= 12000 && time < 23000 && data.rolledDay != day) {
            data.rolledDay = day;
            data.hordeTonight = rollHorde(data, day, random);
            data.hordeAt = 14500 + random.nextInt(3000);
            data.setDirty();
        }

        if (DeadAirConfig.DUSK_CHORUS.get() && time >= 12700 && time < 13600 && data.chorusDay != day) {
            data.chorusDay = day;
            data.setDirty();
            duskChorus(level, now);
        }

        if (data.isHordeNight(day, level.isNight()) && spawning && DeadAirConfig.HORDES.get()) {
            if (time >= data.hordeAt - TELEGRAPH_TICKS && data.telegraphedDay != day) {
                data.telegraphedDay = day;
                data.setDirty();
                for (ServerPlayer player : level.players()) {
                    if (SpawnUtil.isEligible(player)) {
                        telegraph(player, now);
                    }
                }
            }
            if (time >= data.hordeAt && data.hordeSpawnedDay != day) {
                data.hordeSpawnedDay = day;
                data.lastHordeDay = day;
                data.setDirty();
                for (ServerPlayer player : level.players()) {
                    if (SpawnUtil.isEligible(player)) {
                        spawnHorde(level, player, day, now);
                    }
                }
            }
        }

        if (now % 200 == 0 && level.isNight()) {
            driveHordes(level, now);
        }

        if (now % 400 == 0 && spawning && level.isDay() && DeadAirConfig.DAY_WALKERS.get()) {
            for (ServerPlayer player : level.players()) {
                if (SpawnUtil.isEligible(player)) {
                    dayWalker(level, player);
                }
            }
        }
    }

    private static boolean canSpawn(ServerLevel level) {
        return level.getDifficulty() != Difficulty.PEACEFUL && level.getGameRules().getBoolean(GameRules.RULE_DOMOBSPAWNING);
    }

    private static boolean rollHorde(WorldData data, long day, RandomSource random) {
        if (!DeadAirConfig.HORDES.get() || day < 1) {
            return false; // never on the first night
        }
        int every = DeadAirConfig.HORDE_GUARANTEED_EVERY.get();
        if (every > 0 && day - data.lastHordeDay >= every) {
            return true;
        }
        return random.nextDouble() < DeadAirConfig.HORDE_CHANCE.get();
    }

    public static int hordeSize(long day) {
        int size = (int) Math.round(DeadAirConfig.HORDE_BASE_SIZE.get() + DeadAirConfig.HORDE_GROWTH.get() * day);
        return Mth.clamp(size, 1, DeadAirConfig.HORDE_MAX_SIZE.get());
    }

    // ---- sounds ----

    /** Plays a sound to one player only, as if from far away in a given direction. */
    public static void playFrom(ServerPlayer player, SoundEvent sound, double angle, double distance, float volume, float pitch) {
        double x = player.getX() + Math.cos(angle) * distance;
        double z = player.getZ() + Math.sin(angle) * distance;
        player.connection.send(new ClientboundSoundPacket(BuiltInRegistries.SOUND_EVENT.wrapAsHolder(sound),
                SoundSource.HOSTILE, x, player.getEyeY() + 4.0, z, volume, pitch, player.getRandom().nextLong()));
    }

    private static void queue(ServerPlayer player, long at, double angle, double distance, float volume, float pitch) {
        QUEUE.add(new Distant(player.getUUID(), at, angle, distance, volume, pitch));
    }

    private static void playQueued(ServerLevel level, long now) {
        if (QUEUE.isEmpty()) {
            return;
        }
        Iterator<Distant> it = QUEUE.iterator();
        while (it.hasNext()) {
            Distant sound = it.next();
            if (now < sound.at()) {
                continue;
            }
            it.remove();
            Player player = level.getPlayerByUUID(sound.player());
            if (player instanceof ServerPlayer serverPlayer && player.isAlive()) {
                playFrom(serverPlayer, ModSounds.ZOMBIE_DISTANT.get(), sound.angle(), sound.distance(), sound.volume(), sound.pitch());
            }
        }
    }

    /** As the light goes, the dead can be heard waking up, far off, in every direction. */
    private static void duskChorus(ServerLevel level, long now) {
        RandomSource random = level.getRandom();
        for (ServerPlayer player : level.players()) {
            if (!SpawnUtil.isEligible(player) || isDeepUnderground(level, player)) {
                continue;
            }
            int calls = 3 + random.nextInt(3);
            long at = now + random.nextInt(40);
            for (int i = 0; i < calls; i++) {
                queue(player, at, random.nextDouble() * Math.PI * 2.0, 30 + random.nextInt(14),
                        0.8F + random.nextFloat() * 0.4F, 0.55F + random.nextFloat() * 0.25F);
                at += 30 + random.nextInt(90);
            }
        }
    }

    /** The horde can be heard before it arrives: from one direction, growing louder and closer. */
    public static void telegraph(ServerPlayer player, long now) {
        RandomSource random = player.getRandom();
        double bearing = random.nextDouble() * Math.PI * 2.0;
        HORDE_BEARING.put(player.getUUID(), bearing);
        int steps = 8;
        for (int i = 0; i < steps; i++) {
            float t = i / (float) (steps - 1);
            long at = now + (long) (t * (TELEGRAPH_TICKS - 60));
            int voices = 1 + (int) (t * 3.0F);
            for (int v = 0; v < voices; v++) {
                queue(player, at + random.nextInt(30), bearing + (random.nextDouble() - 0.5) * 0.5,
                        46.0 - t * 18.0 + random.nextInt(6), 0.9F + t * 0.6F, 0.5F + random.nextFloat() * 0.25F);
            }
        }
    }

    // ---- spawning ----

    /** Sends a horde at one player from the direction they heard it coming. Returns how many came. */
    public static int spawnHorde(ServerLevel level, ServerPlayer player, long day, long now) {
        RandomSource random = level.getRandom();
        Double heard = HORDE_BEARING.remove(player.getUUID());
        double bearing = heard != null ? heard : random.nextDouble() * Math.PI * 2.0;
        int size = hordeSize(day);
        Vec3 target = player.position();
        int spawned = 0;
        for (int attempt = 0; attempt < size * 4 && spawned < size; attempt++) {
            double angle = bearing + (random.nextDouble() - 0.5) * 0.7;
            double distance = 40.0 + random.nextDouble() * 14.0;
            BlockPos pos = SpawnUtil.surfaceAt(level, target, angle, distance);
            if (pos == null) {
                continue;
            }
            Zombie zombie = SpawnUtil.spawnZombie(level, pos, MobSpawnType.EVENT, z -> {
                ZombieMind mind = ZombieMind.get(z);
                if (mind != null) {
                    mind.hordeDay = day;
                    mind.dormant = false;
                    mind.investigate(target.add((random.nextDouble() - 0.5) * 8.0, 0.0, (random.nextDouble() - 0.5) * 8.0),
                            now, 2400, 30.0F);
                    ZombieTraits.save(z, mind);
                }
            });
            if (zombie != null) {
                spawned++;
            }
        }
        if (spawned > 0) {
            DeadAir.LOG.debug("Horde of {} sent at {}", spawned, player.getGameProfile().getName());
        }
        return spawned;
    }

    /** Through the night the horde keeps homing in on wherever its players are. */
    private static void driveHordes(ServerLevel level, long now) {
        RandomSource random = level.getRandom();
        for (ServerPlayer player : level.players()) {
            if (!SpawnUtil.isEligible(player)) {
                continue;
            }
            AABB area = player.getBoundingBox().inflate(80.0, 40.0, 80.0);
            for (Zombie zombie : level.getEntitiesOfClass(Zombie.class, area, ZombieAI::isAffected)) {
                ZombieMind mind = ZombieMind.get(zombie);
                if (mind != null && mind.isHorde(level) && zombie.getTarget() == null && !mind.dormant) {
                    mind.investigate(player.position().add((random.nextDouble() - 0.5) * 8.0, 0.0, (random.nextDouble() - 0.5) * 8.0),
                            now, 400, 25.0F);
                }
            }
        }
    }

    /** During the day a few stragglers drift in, never where you're looking. */
    private static void dayWalker(ServerLevel level, ServerPlayer player) {
        if (isDeepUnderground(level, player)) {
            return;
        }
        int cap = DeadAirConfig.DAY_WALKER_CAP.get();
        if (cap <= 0) {
            return;
        }
        AABB area = player.getBoundingBox().inflate(48.0, 24.0, 48.0);
        if (level.getEntitiesOfClass(Zombie.class, area, ZombieAI::isAffected).size() >= cap) {
            return;
        }
        RandomSource random = level.getRandom();
        for (int attempt = 0; attempt < 6; attempt++) {
            BlockPos pos = SpawnUtil.surfaceAt(level, player.position(), random.nextDouble() * Math.PI * 2.0, 28.0 + random.nextDouble() * 16.0);
            if (pos == null || SpawnUtil.visibleFrom(player, pos) || level.getNearestPlayer(pos.getX(), pos.getY(), pos.getZ(), 24.0, false) != null) {
                continue;
            }
            if (SpawnUtil.spawnZombie(level, pos, MobSpawnType.EVENT, null) != null) {
                return;
            }
        }
    }

    private static boolean isDeepUnderground(ServerLevel level, ServerPlayer player) {
        return player.getY() < level.getSeaLevel() - 16 && !level.canSeeSky(player.blockPosition());
    }

    // ---- events ----

    /** A horde doesn't quietly vanish because it wandered too far from you. */
    @SubscribeEvent
    public static void onAllowDespawn(MobSpawnEvent.AllowDespawn event) {
        ZombieMind mind = ZombieMind.get(event.getEntity());
        if (mind != null && mind.isHorde(event.getEntity().level())) {
            event.setResult(Event.Result.DENY);
        }
    }

    @SubscribeEvent
    public static void onSleep(PlayerSleepInBedEvent event) {
        if (!(event.getEntity() instanceof ServerPlayer player) || !DeadAirConfig.NO_SLEEP_ON_HORDE_NIGHTS.get()
                || player.level().dimension() != Level.OVERWORLD || event.getResultStatus() != null) {
            return;
        }
        ServerLevel level = player.serverLevel();
        long day = level.getDayTime() / 24000L;
        WorldData data = WorldData.get(level.getServer());
        if (!DeadAirConfig.HORDES.get() || !data.isHordeNight(day, level.isNight()) || !canSpawn(level)) {
            return;
        }
        // You can still claim the bed as your spawn point. You just can't sleep in it tonight.
        event.getOptionalPos().ifPresent(pos -> player.setRespawnPosition(level.dimension(), pos, player.getYRot(), false, true));
        event.setResult(Player.BedSleepingProblem.OTHER_PROBLEM);
        player.displayClientMessage(Component.translatable("deadair.no_sleep").withStyle(ChatFormatting.GRAY, ChatFormatting.ITALIC), true);
    }

    @SubscribeEvent
    public static void onServerStopping(ServerStoppingEvent event) {
        QUEUE.clear();
        HORDE_BEARING.clear();
    }

    private NightDirector() {
    }
}
