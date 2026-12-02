package com.deadair.zombie;

import com.deadair.DeadAir;
import com.deadair.mixin.MobAccessor;
import com.deadair.zombie.goal.BreakBarricadeGoal;
import com.deadair.zombie.goal.DormantGoal;
import com.deadair.zombie.goal.DormantTargetGoal;
import com.deadair.zombie.goal.HuntTargetGoal;
import com.deadair.zombie.goal.InvestigateGoal;
import com.deadair.zombie.goal.SensesGoal;
import javax.annotation.Nullable;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.ai.goal.LookAtPlayerGoal;
import net.minecraft.world.entity.ai.goal.WrappedGoal;
import net.minecraft.world.entity.ai.goal.target.HurtByTargetGoal;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.world.entity.ai.navigation.GroundPathNavigation;
import net.minecraft.world.entity.ai.util.GoalUtils;
import net.minecraft.world.entity.monster.Drowned;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.monster.ZombifiedPiglin;
import net.minecraftforge.event.entity.EntityJoinLevelEvent;
import net.minecraftforge.event.entity.living.MobSpawnEvent;
import net.minecraftforge.eventbus.api.EventPriority;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Rewires every zombie, husk and zombie villager as it enters the world. They stay vanilla
 * entities, so resource packs that retexture zombies still apply.
 */
@Mod.EventBusSubscriber(modid = DeadAir.MOD_ID)
public final class ZombieAI {

    /** Zombies, husks, zombie villagers (and modded subclasses). Not drowned or zombified piglins. */
    public static boolean isAffected(@Nullable Entity entity) {
        return entity instanceof Zombie && !(entity instanceof ZombifiedPiglin) && !(entity instanceof Drowned);
    }

    @SubscribeEvent
    public static void onFinalizeSpawn(MobSpawnEvent.FinalizeSpawn event) {
        if (isAffected(event.getEntity())) {
            ZombieTraits.recordSpawnReason(event.getEntity(), event.getSpawnType());
        }
    }

    @SubscribeEvent(priority = EventPriority.LOW)
    public static void onJoin(EntityJoinLevelEvent event) {
        if (!(event.getLevel() instanceof ServerLevel level) || !isAffected(event.getEntity())) {
            return;
        }
        Zombie zombie = (Zombie) event.getEntity();
        if (ZombieMind.get(zombie) == null) {
            install(zombie, level);
        }
    }

    private static void install(Zombie zombie, ServerLevel level) {
        ZombieMind mind = ZombieMind.attach((MindHolder) zombie);
        ZombieTraits.initialize(zombie, mind, level);

        // Vanilla zombies spot players 35 blocks away with eyes in the backs of their heads,
        // and one getting hit wakes every zombie within 35 blocks, through solid rock.
        zombie.targetSelector.getAvailableGoals().removeIf(ZombieAI::isReplacedTargetGoal);
        // Turning to stare at any nearby player is how vanilla zombies "notice" you without seeing you.
        zombie.goalSelector.getAvailableGoals().removeIf(wrapped -> {
            if (wrapped.getGoal() instanceof LookAtPlayerGoal) {
                stopIfRunning(wrapped);
                return true;
            }
            return false;
        });

        zombie.targetSelector.addGoal(0, new DormantTargetGoal(zombie, mind));
        zombie.targetSelector.addGoal(1, new HurtByTargetGoal(zombie));
        zombie.targetSelector.addGoal(2, new HuntTargetGoal(zombie, mind));

        zombie.goalSelector.addGoal(0, new SensesGoal(zombie, mind));
        zombie.goalSelector.addGoal(0, new DormantGoal(zombie, mind));
        zombie.goalSelector.addGoal(1, new BreakBarricadeGoal(zombie, mind));
        zombie.goalSelector.addGoal(3, new InvestigateGoal(zombie, mind));

        // Plan paths straight through wooden doors: they get broken, not opened.
        if (GoalUtils.hasGroundPathNavigation(zombie)) {
            ((GroundPathNavigation) zombie.getNavigation()).setCanOpenDoors(true);
        }
        ((MobAccessor) zombie).deadair$setLookControl(new ZombieLookControl(zombie, mind));
    }

    private static boolean isReplacedTargetGoal(WrappedGoal wrapped) {
        Class<?> type = wrapped.getGoal().getClass();
        // Zombie#addBehaviourGoals registers exactly one NearestAttackableTargetGoal at priority 2: the player one.
        boolean playerTargeting = wrapped.getPriority() == 2 && type == NearestAttackableTargetGoal.class;
        boolean hurtBy = type == HurtByTargetGoal.class;
        if (playerTargeting || hurtBy) {
            stopIfRunning(wrapped);
            return true;
        }
        return false;
    }

    private static void stopIfRunning(WrappedGoal wrapped) {
        if (wrapped.isRunning()) {
            wrapped.stop();
        }
    }

    private ZombieAI() {
    }
}
