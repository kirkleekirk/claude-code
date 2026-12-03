package com.deadair.world;

import com.deadair.DeadAir;
import com.deadair.infection.Infection;
import com.deadair.infection.TurningHandler;
import com.deadair.noise.NoiseSystem;
import com.deadair.zombie.ZombieAI;
import com.deadair.zombie.ZombieMind;
import com.deadair.zombie.ZombieTraits;
import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.DoubleArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import java.util.Collection;
import java.util.List;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.commands.SharedSuggestionProvider;
import net.minecraft.commands.arguments.EntityArgument;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.event.RegisterCommandsEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * /deadair: for server owners and for trying things out.
 */
@Mod.EventBusSubscriber(modid = DeadAir.MOD_ID)
public final class DeadAirCommands {
    private static final List<String> KINDS = List.of("sleeper", "walker", "runner", "risen");

    @SubscribeEvent
    public static void onRegister(RegisterCommandsEvent event) {
        register(event.getDispatcher());
    }

    private static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("deadair")
                .requires(source -> source.hasPermission(2))
                .then(Commands.literal("horde")
                        .executes(ctx -> horde(ctx, List.of(ctx.getSource().getPlayerOrException())))
                        .then(Commands.argument("targets", EntityArgument.players())
                                .executes(ctx -> horde(ctx, EntityArgument.getPlayers(ctx, "targets")))))
                .then(Commands.literal("infect")
                        .executes(ctx -> infect(ctx, List.of(ctx.getSource().getPlayerOrException()), 0.0))
                        .then(Commands.argument("targets", EntityArgument.players())
                                .executes(ctx -> infect(ctx, EntityArgument.getPlayers(ctx, "targets"), 0.0))
                                .then(Commands.argument("progress", DoubleArgumentType.doubleArg(0.0, 1.0))
                                        .executes(ctx -> infect(ctx, EntityArgument.getPlayers(ctx, "targets"),
                                                DoubleArgumentType.getDouble(ctx, "progress"))))))
                .then(Commands.literal("cure")
                        .executes(ctx -> cure(ctx, List.of(ctx.getSource().getPlayerOrException())))
                        .then(Commands.argument("targets", EntityArgument.players())
                                .executes(ctx -> cure(ctx, EntityArgument.getPlayers(ctx, "targets")))))
                .then(Commands.literal("status")
                        .executes(ctx -> status(ctx, ctx.getSource().getPlayerOrException()))
                        .then(Commands.argument("target", EntityArgument.player())
                                .executes(ctx -> status(ctx, EntityArgument.getPlayer(ctx, "target")))))
                .then(Commands.literal("spawn")
                        .then(Commands.argument("kind", StringArgumentType.word())
                                .suggests((ctx, builder) -> SharedSuggestionProvider.suggest(KINDS, builder))
                                .executes(ctx -> spawn(ctx, StringArgumentType.getString(ctx, "kind")))))
                .then(Commands.literal("noise")
                        .then(Commands.argument("radius", DoubleArgumentType.doubleArg(1.0, 128.0))
                                .executes(ctx -> noise(ctx, DoubleArgumentType.getDouble(ctx, "radius"))))));
    }

    private static int horde(CommandContext<CommandSourceStack> ctx, Collection<ServerPlayer> players) {
        int total = 0;
        for (ServerPlayer player : players) {
            ServerLevel level = player.serverLevel();
            long day = level.getDayTime() / 24000L;
            NightDirector.telegraph(player, level.getGameTime());
            total += NightDirector.spawnHorde(level, player, day, level.getGameTime());
        }
        int count = total;
        ctx.getSource().sendSuccess(() -> Component.translatable("commands.deadair.horde", count), true);
        return count;
    }

    private static int infect(CommandContext<CommandSourceStack> ctx, Collection<ServerPlayer> players, double progress) {
        for (ServerPlayer player : players) {
            Infection.infect(player);
            Infection.setProgress(player, progress);
        }
        ctx.getSource().sendSuccess(() -> Component.translatable("commands.deadair.infect", players.size()), true);
        return players.size();
    }

    private static int cure(CommandContext<CommandSourceStack> ctx, Collection<ServerPlayer> players) {
        for (ServerPlayer player : players) {
            Infection.cure(player);
        }
        ctx.getSource().sendSuccess(() -> Component.translatable("commands.deadair.cure", players.size()), true);
        return players.size();
    }

    private static int status(CommandContext<CommandSourceStack> ctx, ServerPlayer player) {
        ServerLevel level = player.serverLevel();
        long day = level.getDayTime() / 24000L;
        WorldData data = WorldData.get(level.getServer());
        int infection = (int) Math.round(Infection.progress(player) * 100.0);
        int nearby = level.getEntitiesOfClass(Zombie.class, player.getBoundingBox().inflate(48.0), ZombieAI::isAffected).size();
        boolean hordeTonight = data.rolledDay == day && data.hordeTonight;
        Component infected = Infection.isInfected(player)
                ? Component.translatable("commands.deadair.status.infected", infection)
                : Component.translatable("commands.deadair.status.healthy");
        ctx.getSource().sendSuccess(() -> Component.translatable("commands.deadair.status",
                player.getDisplayName(), infected, nearby, day, Component.translatable(hordeTonight ? "gui.yes" : "gui.no")), false);
        return infection;
    }

    private static int spawn(CommandContext<CommandSourceStack> ctx, String kind) throws CommandSyntaxException {
        ServerPlayer player = ctx.getSource().getPlayerOrException();
        ServerLevel level = player.serverLevel();
        if (!KINDS.contains(kind)) {
            ctx.getSource().sendFailure(Component.translatable("commands.deadair.spawn.unknown", String.join(", ", KINDS)));
            return 0;
        }
        Vec3 look = player.getLookAngle();
        Vec3 at = player.position().add(new Vec3(look.x, 0.0, look.z).normalize().scale(4.0));
        if (kind.equals("risen")) {
            Zombie body = TurningHandler.spawnRisen(level, at, player.getYRot() + 180.0F, player.getGameProfile().getName());
            return body != null ? 1 : 0;
        }
        Zombie zombie = SpawnUtil.spawnZombie(level, BlockPos.containing(at), MobSpawnType.COMMAND, z -> {
            ZombieMind mind = ZombieMind.get(z);
            if (mind == null) {
                return;
            }
            mind.dormant = kind.equals("sleeper");
            mind.runner = kind.equals("runner");
            if (mind.dormant) {
                // Facing away from you, head down.
                z.setYRot(player.getYRot());
                z.setYBodyRot(player.getYRot());
                z.setYHeadRot(player.getYRot());
            }
            ZombieTraits.save(z, mind);
        });
        if (zombie == null) {
            ctx.getSource().sendFailure(Component.translatable("commands.deadair.spawn.blocked"));
            return 0;
        }
        return 1;
    }

    private static int noise(CommandContext<CommandSourceStack> ctx, double radius) {
        CommandSourceStack source = ctx.getSource();
        NoiseSystem.emit(source.getLevel(), source.getPosition(), radius, source.getEntity());
        source.sendSuccess(() -> Component.translatable("commands.deadair.noise", (int) radius), false);
        return 1;
    }

    private DeadAirCommands() {
    }
}
