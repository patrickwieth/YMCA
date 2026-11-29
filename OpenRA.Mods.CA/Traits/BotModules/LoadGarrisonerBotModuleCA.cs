#region Copyright & License Information
/*
 * Copyright 2007-2022 The OpenRA Developers (see AUTHORS)
 * This file is part of OpenRA, which is free software. It is made
 * available to you under the terms of the GNU General Public License
 * as published by the Free Software Foundation, either version 3 of
 * the License, or (at your option) any later version. For more
 * information, see COPYING.
 */
#endregion

using System;
using System.Collections.Generic;
using System.Linq;
using OpenRA.Activities;
using OpenRA.Mods.AS.Traits;
using OpenRA.Mods.Common;
using OpenRA.Mods.Common.Activities;
using OpenRA.Mods.Common.Traits;
using OpenRA.Traits;
using TagLib.Id3v2;

namespace OpenRA.Mods.CA.Traits
{
	[TraitLocation(SystemActors.Player)]
	[Desc("Manages AI load unit related with " + nameof(Garrisonable) + " and " + nameof(Garrisoner) + " traits.")]
	public class LoadGarrisonerBotModuleCAInfo : ConditionalTraitInfo
	{
		[Desc("Actor types that can be targeted for load, must have " + nameof(Garrisonable) + ".",
			"Leave this empty to include all actors.")]
		public readonly HashSet<string> GarrisonableUnit = null;

		[Desc("Actor types that used for loading, must have " + nameof(Passenger) + ".",
			"Leave this empty to include all actors.")]
		public readonly HashSet<string> GarrisonerUnit = null;

		[Desc("Scan suitable actors and target in this interval.")]
		public readonly int ScanTick = 457;

		// Opt-in for Urban maps; leave existing bunker/transport AI unchanged.
		public readonly bool IncludeNeutralWorldOwner = false;
		public readonly bool UseUrbanIncomeBuildings = false;
		public readonly int MaxPathChecksPerScan = 0;
		public readonly WDist UrbanSearchRange = WDist.FromCells(16);

		[Desc("Don't load Garrisoner to this actor if damage state is worse than this.")]
		public readonly DamageState ValidDamageState = DamageState.Heavy;

		[Desc("Load passengers max to this amount per scan.")]
		public readonly int PassengersPerScan = 2;

		public override object Create(ActorInitializer init) { return new LoadGarrisonerBotModuleCA(init.Self, this); }
	}

	public class LoadGarrisonerBotModuleCA : ConditionalTrait<LoadGarrisonerBotModuleCAInfo>, IBotTick
	{
		readonly World world;
		readonly Player player;
		readonly Predicate<Actor> unitCannotBeOrdered;
		readonly Predicate<Actor> unitCannotBeOrderedOrIsBusy;
		readonly Predicate<Actor> unitCannotBeOrderedOrIsIdle;
		readonly Predicate<Actor> invalidTransport;

		readonly List<UnitWposWrapper> activeGarrisoner = new();
		readonly List<Actor> stuckGarrisoner = new();
		int minAssignRoleDelayTicks, remainingPathChecks;
		bool Nearby(Actor unit, Actor target) => !Info.IncludeNeutralWorldOwner ||
			(unit.CenterPosition - target.CenterPosition).HorizontalLengthSquared <= (long)Info.UrbanSearchRange.Length * Info.UrbanSearchRange.Length;
		bool CanReach(Actor unit, Actor target) => remainingPathChecks-- > 0 &&
			TerrainBuildMetrics.Measure(world.Map, "urban-ai-path", () => AIUtils.PathExist(unit, target.Location, target));

		public LoadGarrisonerBotModuleCA(Actor self, LoadGarrisonerBotModuleCAInfo info)
			: base(info)
		{
			world = self.World;
			player = self.Owner;
			invalidTransport = a => a == null || a.IsDead || !a.IsInWorld || (a.Owner.RelationshipWith(player) != PlayerRelationship.Neutral && a.Owner != player
				&& !(Info.IncludeNeutralWorldOwner && a.Owner.InternalName == "Neutral"));
			unitCannotBeOrdered = a => a == null || a.IsDead || !a.IsInWorld || a.Owner != player;
			unitCannotBeOrderedOrIsBusy = a => unitCannotBeOrdered(a) || !(a.IsIdle || a.CurrentActivity is FlyIdle);
			unitCannotBeOrderedOrIsIdle = a => unitCannotBeOrdered(a) || a.IsIdle || a.CurrentActivity is FlyIdle;
		}

		bool OrderUrbanIncome(IBot bot)
		{
			// Do not drain the field army: only idle urban infantry, two per
			// objective, bounded candidate/path searches, and no blind assaults.
			var units = world.ActorsWithTrait<UrbanInfantry>()
				.Where(at => !unitCannotBeOrderedOrIsBusy(at.Actor) && !stuckGarrisoner.Contains(at.Actor))
				.OrderBy(at => at.Actor.ActorID).Select(at => at.Actor).Take(8).ToArray();
			if (units.Length == 0) return false;
			var targets = world.ActorsWithTrait<UrbanIncomeBuilding>()
				.Where(at => !invalidTransport(at.Actor) && !at.Trait.Contested && at.Trait.Count(player) < 2)
				.OrderBy(at => (at.Actor.CenterPosition - units[0].CenterPosition).HorizontalLengthSquared)
				.ThenBy(at => at.Actor.ActorID).Take(8).ToArray().Shuffle(world.LocalRandom);
			foreach (var target in targets)
			{
				var sent = 0;
				foreach (var unit in units.Where(u => Nearby(u, target.Actor)).OrderBy(u => (u.CenterPosition - target.Actor.CenterPosition).HorizontalLengthSquared))
				{
					if (remainingPathChecks <= 0) return sent > 0;
					if (!target.Trait.CanEnter(unit) || !CanReach(unit, target.Actor)) continue;
					bot.QueueOrder(new Order("UrbanEnter", unit, Target.FromActor(target.Actor), false));
					activeGarrisoner.Add(new UnitWposWrapper(unit));
					if (++sent >= Math.Min(Info.PassengersPerScan, 2 - target.Trait.Count(player))) break;
				}
				if (sent > 0) return true;
			}
			return false;
		}

		protected override void TraitEnabled(Actor self)
		{
			// Avoid all AIs reevaluating assignments on the same tick, randomize their initial evaluation delay.
			minAssignRoleDelayTicks = world.LocalRandom.Next(0, Info.ScanTick);
		}

		void IBotTick.BotTick(IBot bot)
		{
			if (--minAssignRoleDelayTicks <= 0)
			{
				minAssignRoleDelayTicks = Info.ScanTick;
				remainingPathChecks = Info.MaxPathChecksPerScan > 0 ? Info.MaxPathChecksPerScan : int.MaxValue;

				activeGarrisoner.RemoveAll(u => unitCannotBeOrderedOrIsIdle(u.Actor));
				stuckGarrisoner.RemoveAll(a => unitCannotBeOrdered(a));
				for (var i = 0; i < activeGarrisoner.Count; i++)
				{
					var p = activeGarrisoner[i];
					if (p.Actor.CurrentActivity.ChildActivity != null
						&& p.Actor.CurrentActivity.ChildActivity.ActivityType == ActivityType.Move
						&& p.Actor.CenterPosition == p.WPos)
					{
						stuckGarrisoner.Add(p.Actor);
						bot.QueueOrder(new Order("Stop", p.Actor, false));
						activeGarrisoner.RemoveAt(i);
						i--;
					}

					p.WPos = p.Actor.CenterPosition;
				}

				if (Info.UseUrbanIncomeBuildings && OrderUrbanIncome(bot)) return;

				var tcs = world.ActorsWithTrait<Garrisonable>().Where(
				at =>
				{
					var health = at.Actor.TraitOrDefault<IHealth>()?.DamageState;
					return (Info.GarrisonableUnit == null || Info.GarrisonableUnit.Contains(at.Actor.Info.Name)) && !invalidTransport(at.Actor)
					&& at.Trait.HasSpace(1) && (health == null || health < Info.ValidDamageState);
				}).ToArray();

				if (tcs.Length == 0)
					return;

				var available = world.ActorsWithTrait<Garrisoner>().Where(at => !unitCannotBeOrderedOrIsBusy(at.Actor)
					&& (Info.GarrisonerUnit == null || Info.GarrisonerUnit.Contains(at.Actor.Info.Name)) && !stuckGarrisoner.Contains(at.Actor)).ToArray();
				if (available.Length == 0) return;
				if (Info.IncludeNeutralWorldOwner)
					tcs = tcs.Where(t => available.Any(u => Nearby(u.Actor, t.Actor))).ToArray();
				if (tcs.Length == 0) return;
				var tc = Info.IncludeNeutralWorldOwner ? tcs.OrderBy(t => available.Min(u =>
					(u.Actor.CenterPosition - t.Actor.CenterPosition).HorizontalLengthSquared)).ThenBy(t => t.Actor.ActorID).Take(4).ToArray().Random(world.LocalRandom) : tcs.Random(world.LocalRandom);
				var garrisonable = tc.Trait;
				var transport = tc.Actor;
				var spaceTaken = 0;

				var garrisoner = available.Where(at => Nearby(at.Actor, transport) && !unitCannotBeOrderedOrIsBusy(at.Actor)
					&& (Info.GarrisonerUnit == null || Info.GarrisonerUnit.Contains(at.Actor.Info.Name))
					&& !stuckGarrisoner.Contains(at.Actor)
					&& garrisonable.HasSpace(at.Trait.Info.Weight))
						.OrderBy(at => (at.Actor.CenterPosition - transport.CenterPosition).HorizontalLengthSquared);

				var orderedActors = new List<Actor>();

				var passengerCount = 0;
				foreach (var g in garrisoner)
				{
					if (remainingPathChecks <= 0) break;
					if (!CanReach(g.Actor, transport))
						continue;

					if (garrisonable.HasSpace(spaceTaken + g.Trait.Info.Weight))
					{
						spaceTaken += g.Trait.Info.Weight;
						orderedActors.Add(g.Actor);
						activeGarrisoner.Add(new UnitWposWrapper(g.Actor));
						passengerCount++;
					}

					if (!garrisonable.HasSpace(spaceTaken + 1) || passengerCount >= Info.PassengersPerScan)
						break;
				}

				if (orderedActors.Count > 0)
				{
					// Urban buildings occupy their target cell: an AttackMove to that
					// blocked cell causes repeated unreachable-path searches. The enter
					// activity already chooses a reachable adjacent approach itself.
					if (!Info.IncludeNeutralWorldOwner)
						bot.QueueOrder(new Order("AttackMove", null, Target.FromCell(transport.World, transport.Location), false, groupedActors: orderedActors.ToArray()));
					bot.QueueOrder(new Order("EnterGarrison", null, Target.FromActor(transport), !Info.IncludeNeutralWorldOwner, groupedActors: orderedActors.ToArray()));
				}
			}
		}
	}
}
