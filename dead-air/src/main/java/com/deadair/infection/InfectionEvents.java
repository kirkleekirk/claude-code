package com.deadair.infection;

import com.deadair.DeadAir;
import com.deadair.DeadAirConfig;
import com.deadair.registry.ModDamage;
import com.deadair.registry.ModSounds;
import com.deadair.registry.ModTags;
import com.deadair.zombie.ZombieAI;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.living.LivingDamageEvent;
import net.minecraftforge.event.entity.living.LivingEntityUseItemEvent;
import net.minecraftforge.event.entity.living.LivingUseTotemEvent;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = DeadAir.MOD_ID)
public final class InfectionEvents {

    /** A zombie got its hands on you: it holds on for a moment, and it might bite. */
    @SubscribeEvent
    public static void onDamage(LivingDamageEvent event) {
        if (!(event.getEntity() instanceof ServerPlayer player) || event.getAmount() <= 0.0F) {
            return;
        }
        DamageSource source = event.getSource();
        Entity attacker = source.getEntity();
        if (!ZombieAI.isAffected(attacker) || source.getDirectEntity() != attacker
                || player.isCreative() || player.isSpectator()) {
            return;
        }
        int grab = DeadAirConfig.GRAB_TICKS.get();
        if (grab > 0) {
            player.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, grab, 1, false, false, false));
        }
        if (!DeadAirConfig.INFECTION.get() || Infection.isInfected(player)) {
            return;
        }
        // Armour keeps teeth out, mostly.
        double chance = DeadAirConfig.BITE_CHANCE.get() * (1.0 - Math.min(player.getArmorValue(), 20) / 30.0);
        if (player.getRandom().nextDouble() < chance) {
            Infection.infect(player);
            player.level().playSound(null, player.getX(), player.getEyeY(), player.getZ(), ModSounds.BITE.get(),
                    SoundSource.HOSTILE, 1.0F, 0.9F + player.getRandom().nextFloat() * 0.2F);
            if (DeadAirConfig.BITE_MESSAGE.get()) {
                Infection.message(player, "deadair.bite");
            }
        }
    }

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase == TickEvent.Phase.END && event.player instanceof ServerPlayer player
                && player.isAlive() && player.tickCount % Infection.INTERVAL == 0) {
            Infection.tick(player);
        }
    }

    @SubscribeEvent
    public static void onFinishUsing(LivingEntityUseItemEvent.Finish event) {
        if (!(event.getEntity() instanceof ServerPlayer player) || !Infection.isInfected(player)) {
            return;
        }
        ItemStack item = event.getItem();
        boolean early = Infection.progress(player) < 0.5;
        if (item.is(ModTags.CURES_LATE_INFECTION) || (early && item.is(ModTags.CURES_INFECTION))) {
            Infection.cure(player);
            Infection.message(player, "deadair.cure");
        } else if (item.is(ModTags.CURES_INFECTION)) {
            Infection.message(player, "deadair.cure.too_late");
        }
    }

    /** Coming back from the End keeps the infection. Dying doesn't: you've already turned. */
    @SubscribeEvent
    public static void onClone(PlayerEvent.Clone event) {
        if (!event.isWasDeath()) {
            Infection.copy(event.getOriginal(), event.getEntity());
        }
    }

    /** A totem that saves you from turning burns the infection out of you. */
    @SubscribeEvent
    public static void onTotem(LivingUseTotemEvent event) {
        if (event.getEntity() instanceof ServerPlayer player && event.getSource().is(ModDamage.INFECTION)) {
            Infection.cure(player);
        }
    }

    private InfectionEvents() {
    }
}
