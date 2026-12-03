package com.deadair.mixin;

import com.deadair.zombie.MindHolder;
import net.minecraft.world.entity.Mob;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Mob.class)
public abstract class MobMixin {
    /**
     * Vanilla zombies moan every few seconds. Ours are mostly quiet, and groan on their own
     * schedule (see ZombieSenses#groan), so you can't always hear them coming.
     */
    @Inject(method = "playAmbientSound", at = @At("HEAD"), cancellable = true)
    private void deadair$quietDead(CallbackInfo ci) {
        if (this instanceof MindHolder holder && holder.deadair$getMind() != null) {
            ci.cancel();
        }
    }
}
