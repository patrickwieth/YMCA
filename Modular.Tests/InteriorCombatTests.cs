using NUnit.Framework;
using OpenRA.Mods.CA.Urban;

namespace OpenRA.Mods.CA.Tests
{
	[TestFixture]
	public class InteriorCombatTests
	{
		[TestCase(1, 1, 1, 3, 1, 0)]
		[TestCase(3, 1, 3, 3, 3, 1)]
		[TestCase(6, 2, 6, 4, 4, 2)]
		[TestCase(2, 6, 4, 6, 2, 4)]
		[TestCase(6, 1, 0, 1, 6, 0)]
		[TestCase(1, 6, 1, 0, 0, 6)]
		[TestCase(2, 2, 0, 0, 2, 2)]
		[TestCase(0, 2, 0, 2, 0, 0)]
		[TestCase(2, 0, 2, 0, 0, 0)]
		public void SingleEncounterHasDeterministicSimultaneousLosses(int d, int a, int dp, int ap, int dl, int al)
		{
			Assert.That(InteriorCombat.Losses(d, a, dp, ap), Is.EqualTo((dl, al)));
		}

		[Test]
		public void StrongerSideAlwaysHasSurvivorsAndSwapIsSymmetric()
		{
			for (var d = 1; d <= 6; d++)
				for (var a = 1; a <= 6; a++)
					for (var dp = 0; dp <= 18; dp++)
						for (var ap = 0; ap <= 18; ap++)
						{
							var result = InteriorCombat.Losses(d, a, dp, ap);
							var swapped = InteriorCombat.Losses(a, d, ap, dp);
							Assert.That(result, Is.EqualTo((swapped.Attackers, swapped.Defenders)));
							if (dp > ap) Assert.That(result.Defenders, Is.LessThan(d));
							if (ap > dp) Assert.That(result.Attackers, Is.LessThan(a));
						}
		}
	}
}
