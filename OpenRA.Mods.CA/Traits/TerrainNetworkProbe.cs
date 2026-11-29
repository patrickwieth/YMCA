using System;
using System.IO;
using System.Linq;
using OpenRA.Mods.Common.Traits;
using OpenRA.Mods.AS.Traits;
using OpenRA.Primitives;
using OpenRA.Graphics;
using OpenRA.Widgets;
using OpenRA.Mods.Common.Widgets;
using OpenRA.Traits;

namespace OpenRA.Mods.CA.Traits
{
	[Desc("Explicit loopback multiplayer test marker and network-order/sync audit. Diagnostic maps only.")]
	public class TerrainNetworkProbeInfo : TraitInfo
	{
		public readonly int Ticks = 3000;
		public readonly bool UrbanOccupation = false;
		public readonly bool SinglePlayerSaveLoad = false;
		public override object Create(ActorInitializer init) => new TerrainNetworkProbe(this);
	}

	public class TerrainNetworkProbe : ITick, IPostWorldLoaded, INotifyGameSaved, INotifyGameLoaded
	{
		readonly TerrainNetworkProbeInfo info;
		string path;
		bool complete;
		int sent;
		CPos[] initial;
		Actor[] tanks, houses, objectives, houseInfantry, bankInfantry;
		bool housesSeen, objectivesSeen, evacuationsSeen;
		WorldRenderer renderer;
		Actor saveHouse, saveBank, saveResident, saveDefender, saveAttacker;
		bool saveRequested, saveRestored, saveEvacuating;
		string SaveStatePath => Path.Combine(Platform.SupportDir, "Logs", "urban-save-state.txt");
		void IPostWorldLoaded.PostWorldLoaded(World world, WorldRenderer wr) { renderer = wr; }
		void SaveCheck(bool ok, string message)
		{
			if (!ok) throw new InvalidOperationException("SAVELOAD FAIL: " + message);
		}
		void SaveRecord(string message) => Log.Write("debug", "SAVELOAD " + message);
		void INotifyGameSaved.GameSaved(World world)
		{
			if (info.SinglePlayerSaveLoad && saveRequested)
			{
				SaveRecord("SAVED occupied house and contested income encounter");
				Game.TakeScreenshot();
				complete = true;
			}
		}
		void INotifyGameLoaded.GameLoaded(World world)
		{
			if (!info.SinglePlayerSaveLoad) return;
			var expected = File.ReadAllText(SaveStatePath).Split(',').Select(int.Parse).ToArray();
			var income = saveBank.Trait<UrbanIncomeBuilding>();
			SaveCheck(world.WorldTick >= expected[0] && income.Contested, "restore during the same encounter");
			SaveCheck(world.WorldTick + income.RemainingTicks == expected[1], "interior deadline preserved");
			SaveCheck(saveHouse.Owner.InternalName == "Multi0" && saveHouse.Trait<Garrisonable>().GarrisonerCount == 1 && !saveResident.IsInWorld, "ordinary house occupant restored");
			SaveCheck(income.Count(saveDefender.Owner) == 1 && income.Count(saveAttacker.Owner) == 1 && saveBank.Owner == saveDefender.Owner, "both interior sides and defending owner restored");
			SaveCheck(saveDefender.Owner.PlayerActor.Trait<PlayerResources>().Cash == expected[2], "contested cash retained");
			SaveCheck(saveResident.ActorID == (uint)expected[3] && saveDefender.ActorID == (uint)expected[4] && saveAttacker.ActorID == (uint)expected[5], "removed-from-world actor identities restored");
			saveRestored = true;
			// The native loader intentionally opens the paused options menu.
			// Resume through the real UI callback after all load notifications.
			Game.RunAfterTick(() =>
			{
				var resume = Ui.Root.GetOrNull<ButtonWidget>("RESUME");
				SaveCheck(resume != null, "native post-load Resume button");
				resume.OnClick();
				SaveRecord("RESUME through native options menu");
			});
			renderer.Viewport.UnlockMinimumZoom(.5f);
			renderer.Viewport.AdjustZoom((float)Math.Log(.65f / renderer.Viewport.Zoom));
			renderer.Viewport.Center(saveHouse.CenterPosition);
			world.Selection.Combine(world, new[] { saveHouse }, false, false);
			SaveRecord($"RESTORED tick={world.WorldTick} deadline={expected[1]} house=1 defenders=1 attackers=1");
		}
		void TickSaveLoad(Actor self)
		{
			var world = self.World;
			var tick = world.WorldTick;
			SaveCheck(tick < 2000, "scenario timed out");
			if (tick == 20) world.AddFrameEndTask(w =>
			{
				var player = w.Players.Single(p => p.InternalName == "Multi0");
				var enemy = w.Players.Single(p => p.InternalName == "Creeps");
				saveBank = w.ActorsWithTrait<UrbanIncomeBuilding>().Where(a => a.Trait.Info.Income == 25).OrderBy(a => a.Actor.ActorID).First().Actor;
				saveHouse = w.ActorsWithTrait<Garrisonable>().Where(a => a.Actor.TraitOrDefault<UrbanBuildingDetails>() != null)
					.OrderByDescending(a => (a.Actor.CenterPosition - saveBank.CenterPosition).HorizontalLengthSquared).ThenBy(a => a.Actor.ActorID).First().Actor;
				Actor Spawn(Actor target, Player owner, string type)
				{
					var cell = w.Map.FindTilesInCircle(target.Location, 5).First(c => w.Map.Contains(c) &&
						w.Map.GetTerrainInfo(c).Type == "Clear" && !w.ActorMap.GetActorsAt(c).Any());
					return w.CreateActor(true, "urban.infantry." + type, new TypeDictionary { new OwnerInit(owner), new LocationInit(cell) });
				}
				saveResident = Spawn(saveHouse, player, "rifle");
				saveDefender = Spawn(saveBank, player, "rifle");
				saveAttacker = Spawn(saveBank, enemy, "flame");
				foreach (var unit in w.Actors.Where(a => a.TraitOrDefault<AutoTarget>() != null))
					unit.ResolveOrder(new Order("SetUnitStance", unit, false) { ExtraData = (uint)UnitStance.HoldFire });
				SaveRecord("START native save scenario; NPC setup replayed deterministically");
			});
			if (tick < 100) return;
			if (tick == 100 && !world.IsLoadingGameSave)
			{
				world.IssueOrder(new Order("EnterGarrison", saveResident, Target.FromActor(saveHouse), false));
				world.IssueOrder(new Order("UrbanEnter", saveDefender, Target.FromActor(saveBank), false));
			}
			// Scripted hostile NPC setup is repeated during save catch-up, while
			// human orders above come from the engine's saved order stream.
			if (tick == 350) saveAttacker.ResolveOrder(new Order("UrbanEnter", saveAttacker, Target.FromActor(saveBank), false));
			var income = saveBank.Trait<UrbanIncomeBuilding>();
			if (!saveRequested && !saveRestored && !world.IsLoadingGameSave && income.Contested && income.RemainingTicks <= 75)
			{
				SaveCheck(saveHouse.Trait<Garrisonable>().GarrisonerCount == 1, "house occupied before saving");
				File.WriteAllText(SaveStatePath, string.Join(",", new[] { tick, tick + income.RemainingTicks,
					saveDefender.Owner.PlayerActor.Trait<PlayerResources>().Cash, (int)saveResident.ActorID, (int)saveDefender.ActorID, (int)saveAttacker.ActorID }));
				saveRequested = true;
				renderer.Viewport.UnlockMinimumZoom(.5f);
				renderer.Viewport.AdjustZoom((float)Math.Log(.65f / renderer.Viewport.Zoom));
				renderer.Viewport.Center(saveHouse.CenterPosition);
				world.Selection.Combine(world, new[] { saveHouse }, false, false);
				world.RequestGameSave("urban-state-probe.orasav");
				Game.TakeScreenshot();
			}
			if (!saveRestored) return;
			if (!saveEvacuating && !income.Contested)
			{
				SaveCheck(saveBank.Owner == saveAttacker.Owner && saveDefender.Disposed && income.Count(saveAttacker.Owner) == 1, "restored interior battle resolves normally");
				world.IssueOrder(new Order("Unload", saveHouse, false));
				saveEvacuating = true;
			}
			if (saveEvacuating && saveHouse.Trait<Garrisonable>().GarrisonerCount == 0 && saveResident.IsInWorld)
			{
				SaveCheck(saveHouse.Owner.InternalName == "Neutral", "post-load evacuation restores Neutral");
				SaveRecord("PASS cold restore, garrison identities, contested cash/deadline, battle outcome and live evacuation");
				Game.TakeScreenshot(); complete = true;
			}
		}
		void SetUpUrban(World world)
		{
			houses = tanks.Select(t => world.ActorsWithTrait<Garrisonable>()
				.OrderBy(a => (a.Actor.CenterPosition - t.CenterPosition).HorizontalLengthSquared).ThenBy(a => a.Actor.ActorID).First().Actor).ToArray();
			objectives = tanks.Select(t => world.ActorsWithTrait<UrbanIncomeBuilding>().Where(a => a.Trait.Info.Income == 25)
				.OrderBy(a => (a.Actor.CenterPosition - t.CenterPosition).HorizontalLengthSquared).ThenBy(a => a.Actor.ActorID).First().Actor).ToArray();
			if (houses.Distinct().Count() != 2 || objectives.Distinct().Count() != 2)
				throw new InvalidOperationException("Urban network fixture needs distinct objectives on each bank.");
			Actor Spawn(Actor target, Player owner)
			{
				var cell = world.Map.FindTilesInCircle(target.Location, 5).First(c => world.Map.Contains(c) &&
					world.Map.GetTerrainInfo(c).Type == "Clear" && !world.ActorMap.GetActorsAt(c).Any());
				return world.CreateActor(true, "urban.infantry.rifle", new TypeDictionary { new OwnerInit(owner), new LocationInit(cell) });
			}
			houseInfantry = tanks.Select((t, i) => Spawn(houses[i], t.Owner)).ToArray();
			bankInfantry = tanks.Select((t, i) => Spawn(objectives[i], t.Owner)).ToArray();
		}
		void UrbanOrders(World world, int tick)
		{
			for (var i = 0; i < tanks.Length; i++)
			{
				if (tanks[i].Owner != world.LocalPlayer) continue;
				if (tick == 100 || tick == 1500)
				{
					world.IssueOrder(new Order("EnterGarrison", houseInfantry[i], Target.FromActor(houses[i]), false));
					world.IssueOrder(new Order("UrbanEnter", bankInfantry[i], Target.FromActor(objectives[i]), false));
				}
				if (tick == 1200)
				{
					world.IssueOrder(new Order("Unload", houses[i], false));
					world.IssueOrder(new Order("UrbanEvacuate", world.LocalPlayer.PlayerActor, Target.FromActor(objectives[i]), false));
				}
			}
			housesSeen |= houses.All(a => a.Trait<Garrisonable>().GarrisonerCount == 1 && a.Owner.InternalName != "Neutral");
			objectivesSeen |= objectives.All(a => a.Trait<UrbanIncomeBuilding>().Occupants.Count == 1 && a.Owner.PlayerActor.Trait<PlayerResources>().Earned > 0);
			if (tick > 1200 && tick < 1500)
				evacuationsSeen |= houses.Concat(objectives).All(a => a.Owner.InternalName == "Neutral") && houseInfantry.Concat(bankInfantry).All(a => a.IsInWorld);
		}
		public TerrainNetworkProbe(TerrainNetworkProbeInfo info) { this.info = info; }
		void Record(string message) => File.AppendAllText(path, message + Environment.NewLine);
		void ITick.Tick(Actor self)
		{
			if (complete) return;
			if (info.SinglePlayerSaveLoad) { TickSaveLoad(self); return; }
			var world = self.World;
			var tick = world.WorldTick;
			if (tick < 20) return;
			if (tick == 20)
			{
				if (world.IsReplay || world.LocalPlayer == null || world.LobbyInfo.Clients.Count(c => c.Bot == null && !c.IsObserver) != 2)
					throw new InvalidOperationException("Network test needs two live human clients.");
				path = Path.Combine(Platform.SupportDir, "Logs", "terrain-network.log");
				Directory.CreateDirectory(Path.GetDirectoryName(path)); File.WriteAllText(path, "");
				tanks = world.Actors.Where(a => a.Info.Name == "calibration.networktank").OrderBy(a => a.Owner.InternalName).ToArray();
				if (tanks.Length != 2) throw new InvalidOperationException("Missing multiplayer test tanks.");
				initial = tanks.Select(a => a.Location).ToArray();
				if (info.UrbanOccupation) world.AddFrameEndTask(SetUpUrban);
				Record($"NETWORK START local={world.LocalPlayer.InternalName} map={world.Map.Uid} clients=2");
			}
			if (info.UrbanOccupation && tick > 20) UrbanOrders(world, tick);
			if (tick >= 100 && tick % 150 == 100 && tick < info.Ticks - 200)
			{
				foreach (var tank in tanks.Where(a => a.Owner == world.LocalPlayer))
				{
					var index = Array.IndexOf(tanks, tank);
					var destination = initial[index] + (tick / 150 % 2 == 0 ? new CVec(0, 3) : CVec.Zero);
					// Only the owning client issues this order. Delivery to the other
					// simulation goes through the real server/order manager.
					world.IssueOrder(new Order("Move", tank, Target.FromCell(world, destination), false));
					sent++;
				}
			}
			if (tick % 100 == 0)
				Record($"NETWORK HASH tick={tick} hash={world.SyncHash()} urban={housesSeen},{objectivesSeen},{evacuationsSeen} cells={string.Join(";", tanks.Select(a => a.Location))}");
			if (tick == info.Ticks)
			{
				if (info.UrbanOccupation && (!housesSeen || !objectivesSeen || !evacuationsSeen))
					throw new InvalidOperationException("Urban network occupation, income or evacuation not observed on both banks.");
				if (info.UrbanOccupation) Record("NETWORK URBAN PASS houses, objective income, evacuation and neutral return on both clients.");
				if (sent < 10) throw new InvalidOperationException("Insufficient multiplayer movement orders.");
				Record($"NETWORK COMPLETE ticks={tick} sent={sent}; compare both clients' hashes and actual positions.");
				Game.TakeScreenshot(); complete = true;
			}
		}
	}
}
