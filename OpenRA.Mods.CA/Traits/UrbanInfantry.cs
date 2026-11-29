using System.Collections.Generic;
using OpenRA.Activities;
using OpenRA.Mods.Common.Orders;
using OpenRA.Mods.Common.Traits;
using OpenRA.Traits;

namespace OpenRA.Mods.CA.Traits
{
	[Desc("Explicit eligibility and strength for urban income-building occupation.")]
	public class UrbanInfantryInfo : TraitInfo, Requires<IMoveInfo>
	{
		public readonly int Strength = 1;
		public override object Create(ActorInitializer init) => new UrbanInfantry(this);
	}

	public class UrbanInfantry : IIssueOrder, IResolveOrder, INotifyKilled, INotifyActorDisposing
	{
		public readonly UrbanInfantryInfo Info;
		public UrbanIncomeBuilding Building;
		public UrbanInfantry(UrbanInfantryInfo info)
		{
			Info = info;
			if (info.Strength < 0 || info.Strength > 100) throw new YamlException("Urban strength must be 0..100.");
		}
		public IEnumerable<IOrderTargeter> Orders { get { yield return new UrbanEnterTargeter(); } }
		public Order IssueOrder(Actor self, IOrderTargeter order, in Target target, bool queued) =>
			order.OrderID == "UrbanEnter" ? new Order(order.OrderID, self, target, queued) : null;
		public void ResolveOrder(Actor self, Order order)
		{
			if (order.OrderString != "UrbanEnter" || order.Target.Type != TargetType.Actor) return;
			var target = order.Target.Actor;
			if (target.TraitOrDefault<UrbanIncomeBuilding>()?.CanEnter(self) == true)
				self.QueueActivity(order.Queued, new EnterUrbanBuilding(self, target));
		}
		void Lost(Actor self) { Building?.RemoveLostOccupant(self); Building = null; }
		void INotifyKilled.Killed(Actor self, AttackInfo e) => Lost(self);
		void INotifyActorDisposing.Disposing(Actor self) => Lost(self);
	}

	sealed class UrbanEnterTargeter : UnitOrderTargeter
	{
		public UrbanEnterTargeter() : base("UrbanEnter", 8, "enter", true, true) { }
		public override bool CanTargetActor(Actor self, Actor target, TargetModifiers modifiers, ref string cursor)
		{
			if (modifiers.HasModifier(TargetModifiers.ForceAttack)) return false;
			var building = target.TraitOrDefault<UrbanIncomeBuilding>();
			if (building == null) return false;
			cursor = building.CanEnter(self) ? "enter" : "enter-blocked";
			return true;
		}
		public override bool CanTargetFrozenActor(Actor self, FrozenActor target, TargetModifiers modifiers, ref string cursor) => false;
	}

	sealed class EnterUrbanBuilding : Activity
	{
		readonly Actor destination;
		readonly IMove move;
		public EnterUrbanBuilding(Actor self, Actor destination)
		{
			this.destination = destination;
			move = self.Trait<IMove>();
		}
		public override bool Tick(Actor self)
		{
			if (IsCanceling || destination.IsDead || destination.Disposed || !destination.IsInWorld) return true;
			var building = destination.Trait<UrbanIncomeBuilding>();
			if (!building.CanEnter(self)) return true;
			// Recreate the target each tick: first occupation changes actor generation.
			var target = Target.FromActor(destination);
			if (!move.CanEnterTargetNow(self, target))
			{
				QueueChild(move.MoveToTarget(self, target, destination.CenterPosition));
				return false;
			}
			self.World.AddFrameEndTask(_ =>
			{
				if (self.IsDead || self.Disposed || !self.IsInWorld || destination.IsDead || destination.Disposed) return;
				if (move.CanEnterTargetNow(self, Target.FromActor(destination))) building.Enter(self);
			});
			return true;
		}
	}
}
