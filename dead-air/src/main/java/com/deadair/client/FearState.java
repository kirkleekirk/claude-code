package com.deadair.client;

import com.deadair.DeadAirClientConfig;
import com.deadair.registry.ModSounds;
import com.deadair.zombie.ZombieAI;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.monster.Zombie;

/**
 * How frightened the player should feel right now, worked out on the client from what it can
 * see: how close the dead are, whether they're coming for you, how hurt you are. Drives the
 * vignette and the heartbeat.
 */
public final class FearState {
    private static final double RANGE = 16.0;

    private static float fear;
    private static float previousFear;
    private static int beatTimer;

    public static float get(float partialTick) {
        return Mth.lerp(partialTick, previousFear, fear);
    }

    static void tick(Minecraft mc) {
        LocalPlayer player = mc.player;
        ClientLevel level = mc.level;
        previousFear = fear;
        if (player == null || level == null) {
            fear = 0.0F;
            return;
        }
        float target = 0.0F;
        if (!player.isCreative() && !player.isSpectator() && player.isAlive()) {
            double closest = 0.0;
            int hunting = 0;
            for (Zombie zombie : level.getEntitiesOfClass(Zombie.class, player.getBoundingBox().inflate(RANGE), ZombieAI::isAffected)) {
                if (!zombie.isAlive()) {
                    continue;
                }
                double closeness = Math.max(0.0, 1.0 - zombie.distanceTo(player) / RANGE);
                if (zombie.isAggressive()) {
                    closeness = Math.min(1.0, closeness + 0.15);
                    hunting++;
                } else {
                    closeness *= 0.55;
                }
                closest = Math.max(closest, closeness);
            }
            double crowd = Math.min(0.25, Math.max(0, hunting - 1) * 0.08);
            double hurt = closest > 0.0 && player.getHealth() < player.getMaxHealth() * 0.35F ? 0.15 : 0.0;
            target = (float) Mth.clamp(closest + crowd + hurt, 0.0, 1.0);
        }
        fear += (target - fear) * (target > fear ? 0.08F : 0.02F);

        if (DeadAirClientConfig.HEARTBEAT.get() && fear > 0.45F && player.isAlive()) {
            if (--beatTimer <= 0) {
                float intensity = (fear - 0.45F) / 0.55F;
                beatTimer = (int) Mth.lerp(intensity, 26.0F, 12.0F);
                mc.getSoundManager().play(new SimpleSoundInstance(ModSounds.HEARTBEAT.get().getLocation(), SoundSource.PLAYERS,
                        0.3F + intensity * 0.5F, 0.95F + intensity * 0.1F, SoundInstance.createUnseededRandom(),
                        false, 0, SoundInstance.Attenuation.NONE, 0.0, 0.0, 0.0, true));
            }
        } else {
            beatTimer = 0;
        }
    }

    private FearState() {
    }
}
