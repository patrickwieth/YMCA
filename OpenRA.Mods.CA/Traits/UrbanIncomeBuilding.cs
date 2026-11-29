using System;
using System.Collections.Generic;
using System.Linq;
using System.IO;
using OpenRA.Mods.CA.MapGeneration;
using OpenRA.Mods.CA.Urban;
using OpenRA.Mods.Common;
using OpenRA.Mods.Common.Traits;
using OpenRA.Primitives;
using OpenRA.Traits;

namespace OpenRA.Mods.CA.Traits
{
	[Desc("Infantry occupation and a single timed interior encounter. No outward occupant attacks.")]
	public class UrbanIncomeBuildingInfo : TraitInfo, Requires<BuildingInfo>
	{
		public readonly int Capacity = 6;
		public readonly int Income = 20;
		public readonly WDist NeighborhoodRadius = WDist.Zero;
		public readonly int IncomePerNeighbor = 0;
		public readonly int MaxNeighborhoodBonus = 0;
		public readonly int IncomeMilliseconds = 5000;
		public readonly int CombatMilliseconds = 4000;
		public readonly int InitialDefenders = 0;
		[ActorReference]
		public readonly string InitialDefenderActor = null;
		[GrantedConditionReference]
		public readonly string OccupiedCondition = "urban-occupied";
		public override object Create(ActorInitializer init) => new UrbanIncomeBuilding(init.Self, this);
	}

	public class UrbanIncomeBuilding : ITick, INotifyCreated, INotifyKilled, INotifyActorDisposing, ISync
	{
		readonly Actor self;
		readonly List<Actor> occupants = new();
		readonly HashSet<Player> evacuating = new();
		readonly Player neutral;
		public readonly UrbanIncomeBuildingInfo Info;
		Player defender;
		int occupiedToken = Actor.InvalidConditionToken;
		bool resolving;
		[Sync] int combatEnd;
		[Sync] int nextPayment;
		[Sync] int rosterHash;
		public IReadOnlyList<Actor> Occupants => occupants;
		public bool Contested => occupants.Select(a => a.Owner).Distinct().Skip(1).Any();
		public int RemainingTicks => Math.Max(0, combatEnd - self.World.WorldTick);
		public int NeighborhoodCount => Info.NeighborhoodRadius.Length <= 0 || Info.IncomePerNeighbor == 0 ? 0 :
			self.World.ActorsWithTrait<UrbanBuildingDetails>().Count(a => a.Trait.NeighborhoodContributor &&
				a.Actor.IsInWorld && !a.Actor.IsDead && !a.Actor.Disposed &&
				(a.Actor.CenterPosition - self.CenterPosition).HorizontalLengthSquared <= (long)Info.NeighborhoodRadius.Length * Info.NeighborhoodRadius.Length &&
				a.Actor.TraitOrDefault<IHealth>() is IHealth health && (long)health.HP * 2 >= health.MaxHP);
		public int CurrentIncome => Info.Income + (int)Math.Min((long)Info.MaxNeighborhoodBonus, (long)NeighborhoodCount * Info.IncomePerNeighbor);
		public int Count(Player player) => occupants.Count(a => a.Owner == player);
		int Ticks(int milliseconds) => Math.Max(1, (milliseconds + self.World.Timestep - 1) / self.World.Timestep);

		public UrbanIncomeBuilding(Actor self, UrbanIncomeBuildingInfo info)
		{
			this.self = self;
			Info = info;
			if (info.Capacity < 1 || info.Capacity > 32 || info.Income < 0 || info.IncomeMilliseconds < 1 || info.CombatMilliseconds < 1 ||
				info.IncomePerNeighbor < 0 || info.MaxNeighborhoodBonus < 0 || info.NeighborhoodRadius.Length < 0 ||
				(long)info.Income + info.MaxNeighborhoodBonus > int.MaxValue)
				throw new YamlException("Invalid urban occupation parameters.");
			neutral = self.World.Players.Single(p => p.InternalName == "Neutral");
		}

		void INotifyCreated.Created(Actor actor)
		{
			if (Info.InitialDefenders == 0) return;
			if (Info.InitialDefenders < 0 || Info.InitialDefenders > Info.Capacity || string.IsNullOrEmpty(Info.InitialDefenderActor))
				throw new YamlException("Invalid initial urban defenders.");
			self.World.AddFrameEndTask(world =>
			{
				var owner = world.Players.Single(p => p.InternalName == "Creeps");
				for (var i = 0; i < Info.InitialDefenders; i++)
				{
					var unit = world.CreateActor(true, Info.InitialDefenderActor, new TypeDictionary { new OwnerInit(owner), new LocationInit(self.Location) });
					if (!Enter(unit)) throw new InvalidOperationException("Initial urban defender could not enter.");
				}
			});
		}

		public bool CanEnter(Actor unit)
		{
			var infantry = unit.TraitOrDefault<UrbanInfantry>();
			if (self.IsDead || self.Disposed || !self.IsInWorld || unit.IsDead || unit.Disposed || !unit.IsInWorld ||
				infantry == null || infantry.Building != null || unit.World != self.World || Count(unit.Owner) >= Info.Capacity)
				return false;
			var owners = occupants.Select(a => a.Owner).Distinct().ToArray();
			if (owners.Length == 0 || owners.Contains(unit.Owner)) return true;
			// No third faction or forced takeover of an ally's garrison. Zero strength
			// may occupy empty/friendly buildings, but cannot initiate an assault.
			return owners.Length == 1 && !owners[0].IsAlliedWith(unit.Owner) && infantry.Info.Strength > 0;
		}

		// Called at frame end after movement reaches an adjacent entry cell.
		internal bool Enter(Actor unit)
		{
			if (!CanEnter(unit)) return false;
			unit.CancelActivity();
			unit.World.Remove(unit);
			unit.Trait<UrbanInfantry>().Building = this;
			occupants.Add(unit);
			Refresh();
			return true;
		}

		void Refresh()
		{
			rosterHash = occupants.Aggregate(17, (hash, actor) => unchecked(hash * 31 + (int)actor.ActorID));
			var owners = occupants.Select(a => a.Owner).Distinct().ToArray();
			if (owners.Length < 2)
			{
				combatEnd = 0;
				defender = owners.FirstOrDefault();
			}
			else if (combatEnd == 0)
				combatEnd = self.World.WorldTick + Ticks(Info.CombatMilliseconds);
			var owner = defender ?? neutral;
			if (!self.IsDead && !self.Disposed && self.Owner != owner) self.ChangeOwnerSync(owner);
			if (occupants.Count > 0 && occupiedToken == Actor.InvalidConditionToken)
				occupiedToken = self.GrantCondition(Info.OccupiedCondition);
			else if (occupants.Count == 0 && occupiedToken != Actor.InvalidConditionToken)
				occupiedToken = self.RevokeCondition(occupiedToken);
			nextPayment = self.World.WorldTick + Ticks(Info.IncomeMilliseconds);
		}

		public void RequestEvacuation(Player player)
		{
			if (Count(player) > 0) evacuating.Add(player);
		}

		void Evacuate()
		{
			if (self.IsDead || self.Disposed) return;
			var changed = false;
			foreach (var unit in occupants.Where(a => evacuating.Contains(a.Owner)).ToArray())
			{
				var position = unit.Trait<IPositionable>();
				foreach (var cell in Util.AdjacentCells(self.World, Target.FromActor(self)).Where(self.World.Map.Contains).OrderBy(c => c.X).ThenBy(c => c.Y))
				{
					var subCell = position.GetAvailableSubCell(cell);
					if (subCell == SubCell.Invalid) continue;
					occupants.Remove(unit);
					changed = true;
					unit.Trait<UrbanInfantry>().Building = null;
					position.SetPosition(unit, cell, subCell);
					self.World.Add(unit);
					break;
				}
			}
			evacuating.RemoveWhere(player => Count(player) == 0);
			if (changed) Refresh();
		}

		void ResolveCombat()
		{
			resolving = false;
			if (self.IsDead || self.Disposed || !Contested) return;
			var defending = occupants.Where(a => a.Owner == defender).OrderBy(a => a.Trait<UrbanInfantry>().Info.Strength).ThenBy(a => a.ActorID).ToArray();
			var attacking = occupants.Where(a => a.Owner != defender).OrderBy(a => a.Trait<UrbanInfantry>().Info.Strength).ThenBy(a => a.ActorID).ToArray();
			var losses = InteriorCombat.Losses(defending.Length, attacking.Length,
				defending.Sum(a => a.Trait<UrbanInfantry>().Info.Strength), attacking.Sum(a => a.Trait<UrbanInfantry>().Info.Strength));
			// Decide both casualty sets before killing anything: simultaneous resolution.
			var casualties = defending.Take(losses.Defenders).Concat(attacking.Take(losses.Attackers)).ToArray();
			foreach (var casualty in casualties)
			{
				occupants.Remove(casualty);
				casualty.Trait<UrbanInfantry>().Building = null;
			}
			// Disposal avoids external death explosions/spawns at the former entry
			// position. Prototype interior casualties intentionally grant no kill XP.
			foreach (var casualty in casualties) casualty.Dispose();
			Refresh();
		}

		internal void RemoveLostOccupant(Actor unit)
		{
			self.World.AddFrameEndTask(_ =>
			{
				if (self.IsDead || self.Disposed) return;
				if (occupants.Remove(unit)) Refresh();
			});
		}

		void ITick.Tick(Actor actor)
		{
			if (self.IsDead || self.Disposed) return;
			if (evacuating.Count > 0) self.World.AddFrameEndTask(_ => Evacuate());
			if (Contested)
			{
				if (!resolving && self.World.WorldTick >= combatEnd)
				{
					resolving = true;
					self.World.AddFrameEndTask(_ => ResolveCombat());
				}
				return;
			}
			if (occupants.Count == 0 || self.Owner != defender || defender == neutral) return;
			if (self.World.WorldTick >= nextPayment)
			{
				self.Owner.PlayerActor.Trait<PlayerResources>().GiveCash(CurrentIncome);
				nextPayment = self.World.WorldTick + Ticks(Info.IncomeMilliseconds);
			}
		}

		void DestroyOccupants()
		{
			var victims = occupants.ToArray();
			occupants.Clear();
			evacuating.Clear();
			combatEnd = 0;
			rosterHash = 0;
			foreach (var unit in victims)
			{
				unit.Trait<UrbanInfantry>().Building = null;
				unit.Dispose();
			}
		}
		void INotifyKilled.Killed(Actor actor, AttackInfo e) => DestroyOccupants();
		void INotifyActorDisposing.Disposing(Actor actor) => DestroyOccupants();
	}

	// Saves replay orders against an exact map UID. The generator's temporary
	// archive is deleted on quit, so successful saves need a persistent snapshot.
	// Unknown map classification keeps these snapshots out of all match choosers.
	[TraitLocation(SystemActors.World)]
	public class UrbanSaveMapRetentionInfo : TraitInfo
	{
		public override object Create(ActorInitializer init) => new UrbanSaveMapRetention();
	}
	public class UrbanSaveMapRetention : INotifyGameSaved
	{
		void INotifyGameSaved.GameSaved(World world)
		{
			if (!world.Map.Categories.Contains("Generated Urban")) return;
			var directory = Path.Combine(Platform.SupportDir, "maps", "ca", "saved-generated");
			var path = Path.Combine(directory, "urban-save-" + world.Map.Uid + ".oramap");
			string temporary = null;
			try
			{
				if (File.Exists(path)) ReplayMapProvider.ValidateArchive(File.ReadAllBytes(path), world.Map.Uid);
				else
				{
					var bytes = new ReplayMapProvider().Capture(Game.ModData, world.Map.Uid);
					Directory.CreateDirectory(directory);
					temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
					File.WriteAllBytes(temporary, bytes);
					File.Move(temporary, path);
				}
				Log.Write("debug", "URBAN SAVE MAP retained " + world.Map.Uid);
			}
			catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is InvalidDataException)
			{
				Log.Write("debug", "URBAN SAVE MAP FAILED: " + e);
				TextNotificationsManager.Debug("Urban save map could not be retained: " + e.Message);
			}
			finally
			{
				try { if (temporary != null && File.Exists(temporary)) File.Delete(temporary); }
				catch (IOException e) { Log.Write("debug", "Urban save temporary cleanup: " + e.Message); }
				catch (UnauthorizedAccessException e) { Log.Write("debug", "Urban save temporary cleanup: " + e.Message); }
			}
		}
	}

	public class UrbanEvacuationOrdersInfo : TraitInfo
	{
		public override object Create(ActorInitializer init) => new UrbanEvacuationOrders();
	}
	public class UrbanEvacuationOrders : IResolveOrder
	{
		public void ResolveOrder(Actor self, Order order)
		{
			if (order.OrderString == "UrbanEvacuate" && order.Target.Type == TargetType.Actor)
				order.Target.Actor.TraitOrDefault<UrbanIncomeBuilding>()?.RequestEvacuation(self.Owner);
		}
	}
}
