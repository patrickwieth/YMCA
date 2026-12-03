using System;
using System.Linq;
using OpenRA.Graphics;
using OpenRA.Mods.AS.Traits;
using OpenRA.Mods.Common.Traits;
using OpenRA.Mods.Common.Widgets;
using OpenRA.Widgets;
using OpenRA.Primitives;
using OpenRA.Traits;

namespace OpenRA.Mods.CA.Traits
{
	[Desc("Opt-in native acceptance for urban occupation. Never attach to public gameplay maps.")]
	public class UrbanOccupationProbeInfo : TraitInfo
	{
		public override object Create(ActorInitializer init) => new UrbanOccupationProbe();
	}

	public class UrbanOccupationProbe : ITick, IPostWorldLoaded
	{
		WorldRenderer renderer;
		void IPostWorldLoaded.PostWorldLoaded(World world, WorldRenderer wr) { renderer = wr; }
		Actor bank, first, attacker, late, zero, destructionVictim;
		UrbanIncomeBuilding building;
		Garrisonable houseGarrison;
		Actor houseOccupant, firingTarget;
		Actor[] exitBlockers, capacityUnits;
		readonly Actor[] houseReinforcements = new Actor[5];
		int reinforcementCount;
		int targetHealth;
		CPos exitStart, walkTarget;
		bool oldSelectionTooltip;
		Player player, enemy;
		int phase, since, deadline, cash, selectionHash;
		void Check(bool ok, string message) { if (!ok) throw new InvalidOperationException("URBAN OCCUPATION FAIL: " + message); }
		void Pass(string message) => Log.Write("debug", "URBAN OCCUPATION PASS: " + message);
		Actor Spawn(World world, string type, Player owner)
			=> world.CreateActor(true, "urban.infantry." + type, new TypeDictionary { new OwnerInit(owner), new LocationInit(bank.Location + new CVec(2, 1)) });
		void OrderEnter(Actor unit) => unit.ResolveOrder(new Order("UrbanEnter", unit, Target.FromActor(bank), false));
		void ITick.Tick(Actor self)
		{
			if (phase == 99) return;
			Check(self.World.WorldTick < 3200, "scenario timed out at phase " + phase + "; remaining house occupants: " + houseGarrison?.GarrisonerCount);
			self.World.AddFrameEndTask(world => Run(world));
		}
		void Run(World world)
		{
			var tick = world.WorldTick;
			switch (phase)
			{
				case 0:
					bank = world.Actors.First(a => a.TraitOrDefault<UrbanIncomeBuilding>()?.Info.Income == 25);
					building = bank.Trait<UrbanIncomeBuilding>();
					Check(bank.MouseBounds(renderer).BoundingRect.Width >= 100, "click bounds cover the native building sprite, not pixel values misread as world units");
					Pass("native sprite-sized mouse selection bounds");
					player = world.LocalPlayer;
					var emptyDetails = bank.Trait<UrbanBuildingDetails>().Describe(player);
					Check(emptyDetails.Contains("Type: ") && emptyDetails.Contains("Owner: Neutral") &&
						emptyDetails.Contains("Garrison: 0 / 6") && emptyDetails.Contains("Status: Empty") &&
						emptyDetails.Contains("Income: $") && emptyDetails.Contains(" (paused)") &&
						!emptyDetails.Contains("fire") && !emptyDetails.Contains("No income"), "English empty building details without negative capability labels");
					enemy = world.Players.Single(p => p.InternalName == "Creeps");
					first = Spawn(world, "rifle", player); OrderEnter(first); phase = 1; break;
				case 1:
					if (building.Count(player) != 1) break;
					Check(bank.Owner == player && !first.IsInWorld, "real entry/owner");
					var occupiedDetails = bank.Trait<UrbanBuildingDetails>().Describe(player);
					Check(occupiedDetails.Contains("Garrison: 1 / 6") && occupiedDetails.Contains("Status: Occupied") &&
						occupiedDetails.Contains("Income: $") && occupiedDetails.Contains("Nearby: "), "English occupied building details and live count");
					Check(bank.TraitOrDefault<AttackBase>() == null, "no outward attack trait");
					Pass("movement order enters, owner changes, live UI count, no outward attack");
					var neighbor = world.ActorsWithTrait<UrbanBuildingDetails>().First(a => a.Trait.NeighborhoodContributor &&
						(a.Actor.CenterPosition - bank.CenterPosition).HorizontalLengthSquared <= (long)building.Info.NeighborhoodRadius.Length * building.Info.NeighborhoodRadius.Length).Actor;
					var neighbors = building.NeighborhoodCount;
					Check(neighbors > 0 && building.CurrentIncome == 25 + Math.Min(25, neighbors), "bounded neighborhood bank income");
					var health = neighbor.Trait<Health>();
					var injury = health.HP - health.MaxHP / 4;
					neighbor.InflictDamage(bank, new Damage(injury));
					Check(building.NeighborhoodCount == neighbors - 1, "heavily damaged neighbor stops contributing");
					neighbor.InflictDamage(bank, new Damage(-injury));
					Check(building.NeighborhoodCount == neighbors, "repaired neighbor contributes again");
					Pass("bank neighborhood cap, damage exclusion and repaired-neighbor recovery");
					since = tick; cash = player.PlayerActor.Trait<PlayerResources>().Cash; phase = 2; break;
				case 2:
					if ((tick - since) * world.Timestep < 5200) break;
					Check(player.PlayerActor.Trait<PlayerResources>().Cash >= cash + building.CurrentIncome, "occupied neighborhood income");
					Pass("occupied income paid");
					attacker = Spawn(world, "flame", enemy); OrderEnter(attacker); phase = 3; break;
				case 3:
					if (!building.Contested) break;
					var contestedDetails = bank.Trait<UrbanBuildingDetails>().Describe(player);
					Check(contestedDetails.Contains("Attackers: ") && contestedDetails.Contains("Contested: ") &&
						contestedDetails.Contains(" (paused)"), "English contested building details");
					Check(bank.Owner == player && !attacker.IsInWorld, "defender retains owner");
					deadline = tick + building.RemainingTicks; since = tick;
					Check(building.RemainingTicks * world.Timestep >= 4000 - world.Timestep, "four-second deadline");
					cash = player.PlayerActor.Trait<PlayerResources>().Cash; phase = 4; break;
				case 4:
					if (late == null && tick - since >= 10)
					{
						late = Spawn(world, "rifle", enemy);
						Check(building.Enter(late) && tick + building.RemainingTicks == deadline, "late arrival must not reset deadline");
					}
					if (tick < deadline)
					{
						Check(building.Contested && bank.Owner == player && !first.Disposed, "no premature result");
						Check(player.PlayerActor.Trait<PlayerResources>().Cash == cash, "contested income paused");
						break;
					}
					if (building.Contested) break;
					Check(bank.Owner == enemy && building.Count(enemy) == 2 && first.Disposed, "winner and casualties");
					Pass("single four-second battle, paused income, late arrival, survivor ownership");
					building.RequestEvacuation(enemy); phase = 5; break;
				case 5:
					if (building.Occupants.Count != 0) break;
					Check(bank.Owner.InternalName == "Neutral" && attacker.IsInWorld && late.IsInWorld, "last exit neutralizes");
					attacker.Dispose(); late.Dispose();
					zero = Spawn(world, "rocket", player); OrderEnter(zero); phase = 6; break;
				case 6:
					if (building.Count(player) != 1) break;
					var hostileRocket = Spawn(world, "rocket", enemy);
					Check(!building.CanEnter(hostileRocket), "zero-strength hostile assault rejected");
					hostileRocket.Dispose();
					Pass("zero strength can occupy but cannot initiate hostile assault");
					building.RequestEvacuation(player); phase = 7; break;
				case 7:
					if (building.Occupants.Count != 0) break;
					zero.Dispose();
					first = Spawn(world, "rifle", player); attacker = Spawn(world, "rifle", enemy);
					Check(building.Enter(first) && building.Enter(attacker), "tie setup"); phase = 8; break;
				case 8:
					if (building.Contested) break;
					Check(first.Disposed && attacker.Disposed && bank.Owner.InternalName == "Neutral", "tie clears both sides");
					capacityUnits = new Actor[6];
					for (var i = 0; i < 6; i++)
					{
						capacityUnits[i] = Spawn(world, "rifle", player);
						Check(building.Enter(capacityUnits[i]), "capacity slot " + i);
					}
					var overflow = Spawn(world, "rifle", player);
					Check(!building.CanEnter(overflow), "capacity overflow rejected"); overflow.Dispose();
					Pass("tie clears both sides; capacity enforced");
					building.RequestEvacuation(player); phase = 9; break;
				case 9:
					if (building.Occupants.Count != 0) break;
					// Do not let the completed capacity fixture block the next
					// scenario's exits. Blocked evacuation is tested separately.
					foreach (var unit in capacityUnits) unit.Dispose();
					first = Spawn(world, "rifle", player); attacker = Spawn(world, "flame", enemy);
					Check(building.Enter(first) && building.Enter(attacker), "retreat setup");
					enemy.PlayerActor.ResolveOrder(new Order("UrbanEvacuate", enemy.PlayerActor, Target.FromActor(bank), false));
					phase = 10; break;
				case 10:
					if (building.Contested) break;
					Check(bank.Owner == player && attacker.IsInWorld && !first.Disposed, $"attacker retreat without casualties (owner={bank.Owner.InternalName}, attackerInWorld={attacker.IsInWorld}, attackerDead={attacker.IsDead}, defenderDisposed={first.Disposed})");
					Pass("attacker abort through player order");
					destructionVictim = first; bank.Kill(attacker); phase = 11; break;
				case 11:
					if (!destructionVictim.Disposed) break;
					Check(bank.IsDead && building.Occupants.Count == 0, "destruction cleanup");
					var pump = world.Actors.First(a => a.TraitOrDefault<UrbanIncomeBuilding>()?.Info.Income == 20);
					Check(pump.Trait<UrbanIncomeBuilding>().Enter(Spawn(world, "rifle", player)), "selection fixture");
					world.Selection.Combine(world, new[] { pump }, false, false);
					Pass("destruction cleanup and live selected income building");
					bank = pump; building = pump.Trait<UrbanIncomeBuilding>();
					selectionHash = world.Selection.Hash;
					phase = 12; break;
				case 12:
					if (tick < 1180) break;
					if (building.Occupants.Count == 1)
					{
						Check(building.Enter(Spawn(world, "rifle", player)), "reinforcement for live panel");
						break;
					}
					if (tick < 1210) break; // Let the occupied-building screenshot complete first.
					Check(world.Selection.Hash == selectionHash && Ui.Root.Get("SELECTION_TOOLTIP").Get<LabelWidget>("DESC").Text.Contains("2 / 6"), "panel refreshes without reselecting");
					Pass("live panel changes to 2 / 6 without reselecting");
					var button = Ui.Root.Get<ButtonWidget>("URBAN_EVACUATE");
					Check(button.IsVisible() && button.GetText() == "Evacuate Own Troops", "English real evacuation button visible");
					button.OnClick(); phase = 13; break;
				case 13:
					if (building.Occupants.Count != 0) break;
					Check(bank.Owner.InternalName == "Neutral", "UI evacuation order neutralizes");
					world.Selection.Combine(world, new[] { bank }, false, false);
					since = tick; phase = 14; break;
				case 14:
					if (tick - since < 10) break;
					Check(Ui.Root.Get("SELECTION_TOOLTIP").Get<LabelWidget>("DESC").Text.Contains("0 / 6"), "real selected panel refreshes to empty");
					Check(!Ui.Root.Get<ButtonWidget>("URBAN_EVACUATE").IsVisible(), "empty building hides evacuation action");
					Pass("real evacuation button, neutral return, live panel refresh");
					bank = world.Actors.Where(a => a.TraitOrDefault<Garrisonable>() != null && a.TraitOrDefault<UrbanBuildingDetails>() != null)
						.OrderBy(a => a.ActorID).First();
					houseGarrison = bank.Trait<Garrisonable>();
					houseOccupant = Spawn(world, "rifle", player);
					houseOccupant.ResolveOrder(new Order("EnterGarrison", houseOccupant, Target.FromActor(bank), false));
					phase = 15; break;
				case 15:
					if (houseGarrison.GarrisonerCount != 1) break;
					Check(bank.Owner == player && !houseOccupant.IsInWorld && houseOccupant.Owner == player, "house entry and temporary ownership");
					Check(bank.TraitOrDefault<UrbanIncomeBuilding>() == null, "ordinary houses do not mint income");
					var houseDetails = bank.Trait<UrbanBuildingDetails>().Describe(player);
					Check(houseDetails.Contains("Garrison: 1 / 6") && houseDetails.Contains("Garrison can fire from this building") &&
						!houseDetails.Contains("income") && !houseDetails.Contains("Income:"), "English house firing capability without income text");
					Pass("house movement entry, temporary ownership, count, no income");
					world.Selection.Combine(world, new[] { bank }, false, false);
					renderer.Viewport.AdjustZoom((float)Math.Log(.75f / renderer.Viewport.Zoom));
					renderer.Viewport.Center(bank.CenterPosition);
					firingTarget = Spawn(world, "rifle", enemy);
					firingTarget.ResolveOrder(new Order("SetUnitStance", firingTarget, false) { ExtraData = (uint)UnitStance.HoldFire });
					targetHealth = firingTarget.Trait<Health>().HP;
					bank.ResolveOrder(new Order("Attack", bank, Target.FromActor(firingTarget), false));
					since = tick; phase = 16; break;
				case 16:
					if (tick - since < 80) break;
					Check(firingTarget.IsDead || firingTarget.Trait<Health>().HP < targetHealth, "occupant normal weapon fires out of house");
					Pass("ordinary garrison fires actual occupant weapon");
					if (!firingTarget.Disposed) firingTarget.Dispose();
					world.Selection.Combine(world, new[] { bank }, false, false);
					Game.TakeScreenshot();
					since = tick; phase = 161; break;
				case 161:
					if (houseGarrison.GarrisonerCount != reinforcementCount + 1) break;
					if (reinforcementCount < houseReinforcements.Length)
					{
						var unit = Spawn(world, "rifle", player);
						houseReinforcements[reinforcementCount++] = unit;
						unit.ResolveOrder(new Order("EnterGarrison", unit, Target.FromActor(bank), false));
						break;
					}
					since = tick; phase = 17; break;
				case 17:
					if (tick - since < 10) break;
					var houseButton = Ui.Root.Get<ButtonWidget>("URBAN_EVACUATE");
					Check(houseButton.GetText() == "Evacuate Garrison", "English house evacuation button");
					oldSelectionTooltip = Game.Settings.Game.SelectionTooltip;
					Game.Settings.Game.SelectionTooltip = false;
					Check(houseButton.IsVisible() && Ui.Root.Get("SELECTION_TOOLTIP").IsVisible(), "evacuation action remains available with optional tooltip disabled");
					bank.CancelActivity();
					bank.QueueActivity(new OpenRA.Mods.Common.Activities.Wait(5000));
					exitBlockers = houseGarrison.CurrentAdjacentCells().Where(world.Map.Contains).Select(cell =>
						world.CreateActor(true, "urban.exit-blocker", new TypeDictionary { new OwnerInit(world.Players.First(p => p.InternalName == "Neutral")), new LocationInit(cell) })).ToArray();
					houseButton.OnClick(); since = tick; phase = 170; break;
				case 170:
					if (tick - since < 60) break;
					Check(houseGarrison.GarrisonerCount == 6 && houseReinforcements.Append(houseOccupant).All(a => !a.IsInWorld && !a.Disposed), "blocked exit must retain all six occupants");
					Pass("fully blocked house exit retains occupant without invalid subcell fallback");
					foreach (var blocker in exitBlockers) blocker.Dispose();
					// No second click: the original request must resume automatically.
					phase = 18; break;
				case 18:
					if (houseGarrison.GarrisonerCount != 0) break;
					since = tick; phase = 180; break;
				case 180:
					// Nudge movement temporarily separates the logical destination from
					// the interpolated centre. Check after those short moves settle.
					if (tick - since < 40) break;
					Check(bank.Owner.InternalName == "Neutral" && houseOccupant.IsInWorld && houseOccupant.Owner == player, "house last exit restores Neutral without transferring infantry");
					Check(houseReinforcements.Append(houseOccupant).All(a => a.IsInWorld && a.Owner == player &&
						world.Map.CellContaining(a.CenterPosition) == a.Location && !bank.OccupiesSpace.OccupiedCells().Any(c => c.Cell == a.Location)),
						"all six evacuated infantry physically stand in free exit cells, not inside the building");
					Pass("house real UI evacuation, interrupted activity, blocked-exit retry and neutral return");
					Game.Settings.Game.SelectionTooltip = oldSelectionTooltip;
					exitStart = houseOccupant.Location;
					walkTarget = world.Map.FindTilesInCircle(bank.Location, 6).First(c =>
						(c - bank.Location).LengthSquared >= 16 && houseOccupant.Trait<IPositionable>().CanEnterCell(c, null, BlockedByActor.All));
					houseOccupant.ResolveOrder(new Order("Move", houseOccupant, Target.FromCell(world, walkTarget), false));
					since = tick; phase = 181; break;
				case 181:
					if (houseOccupant.Location != walkTarget && tick - since < 150) break;
					Check(houseOccupant.Location == walkTarget && houseOccupant.Location != exitStart, "evacuated infantry can actually walk away");
					Pass("all six infantry evacuated; representative infantry reaches a new movement destination");
					foreach (var unit in houseReinforcements) unit.Dispose();
					houseOccupant.Dispose();
					houseOccupant = Spawn(world, "rifle", enemy);
					houseOccupant.ResolveOrder(new Order("EnterGarrison", houseOccupant, Target.FromActor(bank), false));
					phase = 19; break;
				case 19:
					if (houseGarrison.GarrisonerCount != 1) break;
					Check(bank.Owner == enemy && houseOccupant.Owner == enemy, "opposing side can reoccupy vacated house");
					Check(houseGarrison.HasSpace(5) && !houseGarrison.HasSpace(6), "house six-person weight limit");
					bank.Kill(bank); phase = 20; break;
				case 20:
					if (!houseOccupant.Disposed) break;
					Check(bank.IsDead, "house destruction removes occupants");
					Pass("house reoccupation and destruction cleanup");
					var markets = world.Actors.Where(a => a.TraitOrDefault<UrbanIncomeBuilding>()?.Info.Income == 10).ToArray();
					if (markets.Length == 0) { Pass("COMPLETE"); phase = 99; break; }
					foreach (var market in markets)
						Check(market.TraitOrDefault<AttackBase>() == null && market.TraitOrDefault<Garrisonable>() == null && market.Trait<UrbanIncomeBuilding>().Info.Capacity == 4,
							"every residential income variant has four interior slots and no outward garrison weapons");
					bank = markets[0]; building = bank.Trait<UrbanIncomeBuilding>();
					capacityUnits = new Actor[8];
					capacityUnits[0] = Spawn(world, "rifle", player);
					OrderEnter(capacityUnits[0]); phase = 200; break;
				case 200:
					if (building.Count(player) != 1) break;
					Check(!capacityUnits[0].IsInWorld && bank.Owner == player, "real movement order enters residential income building");
					for (var i = 1; i < 8; i++)
					{
						capacityUnits[i] = Spawn(world, i < 4 ? "rifle" : "flame", i < 4 ? player : enemy);
						Check(building.Enter(capacityUnits[i]), "market interior capacity slot " + i);
					}
					foreach (var owner in new[] { player, enemy })
					{
						var extra = Spawn(world, "rifle", owner);
						Check(!building.CanEnter(extra), "market rejects fifth occupant on each side"); extra.Dispose();
					}
					Check(building.Contested && bank.Owner == player, "market contested under defender control");
					cash = player.PlayerActor.Trait<PlayerResources>().Cash; phase = 21; break;
				case 21:
					if (building.Contested)
					{
						Check(player.PlayerActor.Trait<PlayerResources>().Cash == cash, "market pauses contested income"); break;
					}
					Check(bank.Owner == enemy && building.Count(enemy) == 3 && capacityUnits.Take(4).All(a => a.Disposed) && capacityUnits.Skip(4).Count(a => a.Disposed) == 1, "market internal combat captures the building with proportional attacker casualties");
					cash = enemy.PlayerActor.Trait<PlayerResources>().Cash; since = tick; phase = 22; break;
				case 22:
					if ((tick - since) * world.Timestep < 5200) break;
					Check(enemy.PlayerActor.Trait<PlayerResources>().Cash >= cash + 10, "captured residential market pays its new holder");
					building.RequestEvacuation(enemy); phase = 23; break;
				case 23:
					if (building.Occupants.Count != 0) break;
					Check(bank.Owner.InternalName == "Neutral" && capacityUnits.Skip(4).Count(a => a.IsInWorld) == 3, "market evacuation restores Neutral and surviving troops");
					Pass("residential income: no outward fire, 4+4 capacity, contested pause, internal takeover, payout, evacuation");
					Pass("COMPLETE"); phase = 99; break;
			}
		}
	}
}
