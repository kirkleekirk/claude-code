package com.deadair.mixin;

import com.deadair.DeadAirConfig;
import com.deadair.zombie.MindHolder;
import com.deadair.zombie.ZombieAI;
import com.deadair.zombie.ZombieMind;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.monster.Zombie;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(Zombie.class)
public abstract class ZombieMixin implements MindHolder {
    @Unique
    private ZombieMind deadair$mind;

    @Override
    public ZombieMind deadair$getMind() {
        return deadair$mind;
    }

    @Override
    public void deadair$setMind(ZombieMind mind) {
        this.deadair$mind = mind;
    }

    /** The dead don't burn in daylight (configurable). Drowned are left alone. */
    @Inject(method = "isSunSensitive", at = @At("HEAD"), cancellable = true)
    private void deadair$sunSensitivity(CallbackInfoReturnable<Boolean> cir) {
        if (!DeadAirConfig.BURN_IN_DAYLIGHT.get() && ZombieAI.isAffected((Zombie) (Object) this)) {
            cir.setReturnValue(false);
        }
    }

    /** No baby zombies (configurable). */
    @Inject(method = "getSpawnAsBabyOdds", at = @At("HEAD"), cancellable = true)
    private static void deadair$babyOdds(RandomSource random, CallbackInfoReturnable<Boolean> cir) {
        if (!DeadAirConfig.BABY_ZOMBIES.get()) {
            cir.setReturnValue(false);
        }
    }
}
