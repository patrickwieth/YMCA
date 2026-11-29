using System;
using System.Linq;
using OpenRA.Mods.AS.Traits;
using OpenRA.Traits;

namespace OpenRA.Mods.CA.Traits
{
	public class UrbanBuildingDetailsInfo : TraitInfo
	{
		public readonly string Kind = "Wohnhaus";
		public readonly bool NeighborhoodContributor = false;
		public override object Create(ActorInitializer init) => new UrbanBuildingDetails(init.Self, this);
	}

	public class UrbanBuildingDetails : IProvideTooltipInfo, INotifyGarrisonerEntered, INotifyGarrisonerExited
	{
		readonly Actor self;
		readonly UrbanBuildingDetailsInfo info;
		public UrbanBuildingDetails(Actor self, UrbanBuildingDetailsInfo info) { this.self = self; this.info = info; }
		// AS neutral actors can be allied by default, so its generic ownership
		// helper deliberately skips them. Urban civilian capture is explicit.
		void INotifyGarrisonerEntered.OnGarrisonerEntered(Actor actor, Actor unit)
		{
			// Native EnterGarrison/initial-load notifications run at frame end.
			// Commit immediately so a simultaneous hostile arrival sees the owner.
			if (actor.Owner.InternalName == "Neutral") actor.ChangeOwnerSync(unit.Owner);
		}
		void INotifyGarrisonerExited.OnGarrisonerExited(Actor actor, Actor unit)
		{
			actor.World.AddFrameEndTask(world =>
			{
				if (!actor.IsDead && !actor.Disposed && actor.Trait<Garrisonable>().GarrisonerCount == 0)
					actor.ChangeOwnerSync(world.Players.First(p => p.InternalName == "Neutral"));
			});
		}
		public bool IsTooltipVisible(Player forPlayer) => self.IsInWorld && !self.IsDead;
		public bool NeighborhoodContributor => info.NeighborhoodContributor;
		public string TooltipText => Describe(self.World.LocalPlayer);
		public string Describe(Player viewer)
		{
			var income = self.TraitOrDefault<UrbanIncomeBuilding>();
			var owner = self.Owner.InternalName == "Neutral" ? "Neutral" : self.Owner.PlayerName;
			var text = $"Typ: {info.Kind}\nBesitzer: {owner}";
			if (income == null)
			{
				var garrison = self.TraitOrDefault<Garrisonable>();
				if (garrison == null) return text + "\nNicht besetzbar";
				return text + $"\nBesatzung: {garrison.GarrisonerCount} / {garrison.Info.MaxWeight}" +
					"\nFeuer nach aussen: normale Infanteriewaffen\nKein Einkommen; Besitzer kann Besatzung raeumen";
			}
			var defenders = income.Count(self.Owner);
			text += $"\nBesatzung: {defenders} / {income.Info.Capacity}";
			if (income.Contested)
				text += $"\nAngreifer: {income.Occupants.Count - defenders} / {income.Info.Capacity}" +
					$"\nUmkaempft: {Math.Ceiling(income.RemainingTicks * self.World.Timestep / 1000d):0} s";
			else text += income.Occupants.Count == 0 ? "\nStatus: leer" : "\nStatus: besetzt";
			text += $"\nEinnahmen: ${income.CurrentIncome} / {income.Info.IncomeMilliseconds / 1000d:0.#} s";
			if (income.Contested || income.Occupants.Count == 0) text += " (pausiert)";
			if (income.Info.IncomePerNeighbor > 0)
				text += $"\nUmfeld: {income.NeighborhoodCount} intakte Zivilgebaeude (>=50% HP), Bonus max. ${income.Info.MaxNeighborhoodBonus}";
			return text + "\nKein Feuer nach aussen";
		}
	}
}
