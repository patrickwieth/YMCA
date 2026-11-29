using System;

namespace OpenRA.Mods.CA.Urban
{
	// Prototype balance, deliberately separate from weapon damage and engine timing.
	public static class InteriorCombat
	{
		public static (int Defenders, int Attackers) Losses(int defenders, int attackers, int defensePower, int attackPower)
		{
			if (defenders < 0 || attackers < 0 || defensePower < 0 || attackPower < 0)
				throw new ArgumentOutOfRangeException(nameof(defenders));
			if (defenders == 0 || attackers == 0) return (0, 0);
			if (defensePower == attackPower) return (defenders, attackers);
			if (defensePower > attackPower)
				return ((int)Math.Min(defenders - 1, (long)defenders * attackPower / defensePower), attackers);
			return (defenders, (int)Math.Min(attackers - 1, (long)attackers * defensePower / attackPower));
		}
	}
}
