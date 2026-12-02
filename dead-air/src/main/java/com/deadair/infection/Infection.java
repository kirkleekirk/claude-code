package com.deadair.infection;

import com.deadair.DeadAirConfig;
import com.deadair.registry.ModDamage;
import com.deadair.registry.ModSounds;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.ChatFormatting;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.protocol.game.ClientboundSoundPacket;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.RandomSource;
import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.effect.MobEffectCategory;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.player.Player;

/**
 * Rule four: don't let them touch you. A bite starts a slow infection that runs its course over
 * a few in-game days (only while you're online), worsening in stages until you die and get
 * back up. A golden apple stops it early; only an enchanted one stops it late.
 */
public final class Infection {
    private static final String ROOT = "deadair";
    private static final String TICKS = "infection_ticks";
    private static final String STAGE = "infection_stage";
    /** {@link #tick} runs this often. */
    public static final int INTERVAL = 20;

    private static CompoundTag data(Player player) {
        CompoundTag persistent = player.getPersistentData();
        if (!persistent.contains(ROOT, Tag.TAG_COMPOUND)) {
            persistent.put(ROOT, new CompoundTag());
        }
        return persistent.getCompound(ROOT);
    }

    public static boolean isInfected(Player player) {
        return data(player).contains(TICKS);
    }

    private static double totalTicks() {
        return DeadAirConfig.INFECTION_DAYS.get() * 24000.0;
    }

    /** 0 when healthy, 1 when it takes you. */
    public static double progress(Player player) {
        CompoundTag t = data(player);
        return t.contains(TICKS) ? Math.min(1.0, t.getInt(TICKS) / totalTicks()) : 0.0;
    }

    public static int stage(double progress) {
        return progress >= 0.75 ? 3 : progress >= 0.5 ? 2 : progress >= 0.25 ? 1 : 0;
    }

    public static void infect(ServerPlayer player) {
        CompoundTag t = data(player);
        if (!t.contains(TICKS)) {
            t.putInt(TICKS, 0);
            t.putInt(STAGE, 0);
        }
    }

    /** For commands: jump the infection to a given point. */
    public static void setProgress(ServerPlayer player, double progress) {
        CompoundTag t = data(player);
        t.putInt(TICKS, (int) (Math.max(0.0, Math.min(1.0, progress)) * totalTicks()));
        t.putInt(STAGE, stage(progress));
    }

    public static void cure(ServerPlayer player) {
        CompoundTag t = data(player);
        t.remove(TICKS);
        t.remove(STAGE);
        // Our symptoms are the ambient, particle-free ones. Leave real potions alone.
        List<MobEffect> ours = new ArrayList<>();
        for (MobEffectInstance effect : player.getActiveEffects()) {
            if (effect.isAmbient() && !effect.isVisible() && effect.getEffect().getCategory() != MobEffectCategory.BENEFICIAL) {
                ours.add(effect.getEffect());
            }
        }
        ours.forEach(player::removeEffect);
    }

    public static void copy(Player from, Player to) {
        CompoundTag source = data(from);
        if (source.contains(TICKS)) {
            CompoundTag target = data(to);
            target.putInt(TICKS, source.getInt(TICKS));
            target.putInt(STAGE, source.getInt(STAGE));
        }
    }

    /** Runs every {@link #INTERVAL} ticks for each living player on the server. */
    public static void tick(ServerPlayer player) {
        CompoundTag t = data(player);
        if (!t.contains(TICKS)) {
            return;
        }
        if (!DeadAirConfig.INFECTION.get()) {
            cure(player);
            return;
        }
        if (player.isCreative() || player.isSpectator()) {
            return;
        }
        int ticks = t.getInt(TICKS) + INTERVAL;
        t.putInt(TICKS, ticks);
        double progress = Math.min(1.0, ticks / totalTicks());
        int stage = stage(progress);
        if (stage > t.getInt(STAGE)) {
            t.putInt(STAGE, stage);
            message(player, "deadair.infection.stage" + stage);
        }
        symptoms(player, progress, stage, ticks / INTERVAL);
        if (progress >= 1.0) {
            player.hurt(ModDamage.infection(player.level()), Float.MAX_VALUE);
        }
    }

    private static void symptoms(ServerPlayer player, double progress, int stage, int beat) {
        RandomSource random = player.getRandom();
        switch (stage) {
            case 0 -> {
                if (random.nextInt(240) == 0) {
                    effect(player, MobEffects.HUNGER, 200, 0);
                }
            }
            case 1 -> {
                if (random.nextInt(90) == 0) {
                    effect(player, MobEffects.HUNGER, 300, 0);
                }
                if (random.nextInt(120) == 0) {
                    effect(player, MobEffects.WEAKNESS, 200, 0);
                }
            }
            case 2 -> {
                effect(player, MobEffects.WEAKNESS, 60, 0);
                if (random.nextInt(60) == 0) {
                    effect(player, MobEffects.HUNGER, 300, 0);
                }
                if (random.nextInt(90) == 0) {
                    effect(player, MobEffects.DIG_SLOWDOWN, 300, 0);
                }
                if (random.nextInt(150) == 0) {
                    effect(player, MobEffects.CONFUSION, 120, 0);
                }
            }
            default -> {
                effect(player, MobEffects.WEAKNESS, 60, 1);
                effect(player, MobEffects.MOVEMENT_SLOWDOWN, 60, 0);
                if (random.nextInt(30) == 0) {
                    effect(player, MobEffects.HUNGER, 300, 1);
                }
                if (random.nextInt(45) == 0) {
                    effect(player, MobEffects.DARKNESS, 160, 0);
                }
                if (random.nextInt(70) == 0) {
                    effect(player, MobEffects.CONFUSION, 140, 0);
                }
                if (progress > 0.9) {
                    // Near the end you can hear your own heart, slowing down.
                    int every = progress < 0.95 ? 1 : progress < 0.98 ? 2 : 3;
                    if (beat % every == 0) {
                        player.connection.send(new ClientboundSoundPacket(
                                BuiltInRegistries.SOUND_EVENT.wrapAsHolder(ModSounds.HEARTBEAT.get()), SoundSource.PLAYERS,
                                player.getX(), player.getEyeY(), player.getZ(), 0.7F, 0.85F, random.nextLong()));
                    }
                }
            }
        }
    }

    private static void effect(ServerPlayer player, MobEffect effect, int duration, int amplifier) {
        // Ambient and particle-free: a symptom, not a potion.
        player.addEffect(new MobEffectInstance(effect, duration, amplifier, true, false, true));
    }

    static void message(ServerPlayer player, String key) {
        player.displayClientMessage(Component.translatable(key).withStyle(ChatFormatting.GRAY, ChatFormatting.ITALIC), true);
    }

    private Infection() {
    }
}
