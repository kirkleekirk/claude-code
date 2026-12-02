package com.deadair.client;

import com.deadair.DeadAir;
import com.deadair.DeadAirClientConfig;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.DimensionSpecialEffects;
import net.minecraft.client.renderer.FogRenderer;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.material.FogType;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.ViewportEvent;
import net.minecraftforge.client.event.sound.PlaySoundEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Nights you can't see far into, and that are quiet: no soundtrack, just whatever is out there.
 */
@Mod.EventBusSubscriber(modid = DeadAir.MOD_ID, value = Dist.CLIENT)
public final class ClientAtmosphere {
    private static boolean musicSilenced;

    /** 0 in daylight, 1 in full night. Storms count for a little. */
    static float nightFactor(ClientLevel level, float partialTick) {
        if (level.dimension() != Level.OVERWORLD || level.effects().skyType() != DimensionSpecialEffects.SkyType.NORMAL) {
            return 0.0F;
        }
        return Mth.clamp((1.0F - level.getSkyDarken(partialTick)) / 0.8F, 0.0F, 1.0F);
    }

    @SubscribeEvent
    public static void onRenderFog(ViewportEvent.RenderFog event) {
        if (!DeadAirClientConfig.NIGHT_FOG.get() || event.getMode() != FogRenderer.FogMode.FOG_TERRAIN
                || event.getType() != FogType.NONE) {
            return;
        }
        ClientLevel level = Minecraft.getInstance().level;
        if (level == null) {
            return;
        }
        Entity viewer = event.getCamera().getEntity();
        if (viewer instanceof LivingEntity living && (living.hasEffect(MobEffects.BLINDNESS) || living.hasEffect(MobEffects.DARKNESS))) {
            return;
        }
        float night = nightFactor(level, (float) event.getPartialTick());
        float limit = DeadAirClientConfig.NIGHT_FOG_DISTANCE.get().floatValue();
        float far = event.getFarPlaneDistance();
        if (night <= 0.01F || far <= limit) {
            return;
        }
        float distance = Mth.lerp(night, far, limit);
        event.setFarPlaneDistance(distance);
        event.setNearPlaneDistance(Math.min(event.getNearPlaneDistance(), distance * 0.1F));
        event.setCanceled(true);
    }

    @SubscribeEvent
    public static void onPlaySound(PlaySoundEvent event) {
        SoundInstance sound = event.getSound();
        if (sound != null && sound.getSource() == SoundSource.MUSIC && shouldSilenceMusic(Minecraft.getInstance())) {
            event.setSound(null);
        }
    }

    private static boolean shouldSilenceMusic(Minecraft mc) {
        return DeadAirClientConfig.SILENCE_MUSIC_AT_NIGHT.get() && mc.level != null && nightFactor(mc.level, 1.0F) > 0.6F;
    }

    @SubscribeEvent
    public static void onClientTick(TickEvent.ClientTickEvent event) {
        if (event.phase != TickEvent.Phase.END) {
            return;
        }
        Minecraft mc = Minecraft.getInstance();
        if (mc.isPaused()) {
            return;
        }
        boolean silence = shouldSilenceMusic(mc);
        if (silence && !musicSilenced) {
            mc.getMusicManager().stopPlaying();
        }
        musicSilenced = silence;
        FearState.tick(mc);
    }

    private ClientAtmosphere() {
    }
}
