#region Copyright & License Information
/*
 * Copyright 2007-2020 The OpenRA Developers (see AUTHORS)
 * This file is part of OpenRA, which is free software. It is made
 * available to you under the terms of the GNU General Public License
 * as published by the Free Software Foundation, either version 3 of
 * the License, or (at your option) any later version. For more
 * information, see COPYING.
 */
#endregion

using System;
using System.Linq;
using OpenRA.Mods.CA.Traits;
using OpenRA.Mods.CA.Tooltips;
using OpenRA.Mods.AS.Widgets;
using OpenRA.Mods.Common;
using OpenRA.Mods.Common.Traits;
using OpenRA.Mods.Common.Widgets;
using OpenRA.Mods.Common.Warheads;
using OpenRA.Primitives;
using OpenRA.Traits;
using OpenRA.Widgets;

namespace OpenRA.Mods.CA.Widgets.Logic
{
	public class SelectionTooltipLogic : ChromeLogic
	{
		static readonly Color StrengthsTextColor = Color.FromArgb(0x33, 0xDD, 0x33);
		static readonly Color WeaknessesTextColor = Color.FromArgb(0xEE, 0x55, 0x55);
		static readonly Color AttributesTextColor = Color.FromArgb(0xFF, 0xFF, 0x00);
		static readonly Damage PreviewDamage = new Damage(100);

		readonly World world;
		int selectionHash;
		int nextUrbanRefresh;
		readonly ButtonWidget urbanEvacuate;
		readonly int originalDescLabelY;
		readonly Widget widget;
		int originalDescLabelHeight;
		int iconMargin;
		int X;
		int Y;

		[ObjectCreator.UseCtor]
		public SelectionTooltipLogic(Widget widget, World world)
		{
			this.world = world;
			this.widget = widget;
			// Hiding optional statistics must not hide the only income-building
			// evacuation action (also used for your troops inside an enemy building).
			widget.IsVisible = () => (Game.Settings.Game.SelectionTooltip && !Game.Settings.Debug.PerfText) || urbanEvacuate.IsVisible();
			originalDescLabelHeight = -1;
			iconMargin = -1;

			X = widget.Bounds.X;
			Y = widget.Bounds.Y;
			originalDescLabelY = widget.Get<LabelWidget>("DESC").Bounds.Y;
			urbanEvacuate = new ButtonWidget(Game.ModData)
			{
				Id = "URBAN_EVACUATE",
				Bounds = new WidgetBounds(9, 0, 210, 26),
				GetText = () => world.Selection.Actors.FirstOrDefault()?.TraitOrDefault<OpenRA.Mods.AS.Traits.Garrisonable>() != null
					? "Hausbesatzung raeumen" : "Eigene Besatzung raeumen",
				IsVisible = () => world.LocalPlayer != null &&
					((world.Selection.Actors.FirstOrDefault()?.TraitOrDefault<UrbanIncomeBuilding>()?.Count(world.LocalPlayer) ?? 0) > 0 ||
						(world.Selection.Actors.FirstOrDefault() is Actor house && house.Owner == world.LocalPlayer &&
						 house.TraitOrDefault<UrbanBuildingDetails>() != null &&
						 (house.TraitOrDefault<OpenRA.Mods.AS.Traits.Garrisonable>()?.GarrisonerCount ?? 0) > 0)),
				OnClick = () =>
				{
					var target = world.Selection.Actors.FirstOrDefault();
					if (world.LocalPlayer != null && target?.TraitOrDefault<UrbanIncomeBuilding>()?.Count(world.LocalPlayer) > 0)
						world.IssueOrder(new Order("UrbanEvacuate", world.LocalPlayer.PlayerActor, Target.FromActor(target), false));
					else if (target != null && target.Owner == world.LocalPlayer && target.TraitOrDefault<UrbanBuildingDetails>() != null &&
						target.TraitOrDefault<OpenRA.Mods.AS.Traits.Garrisonable>()?.GarrisonerCount > 0)
						world.IssueOrder(new Order("Unload", target, false));
				},
			};
			widget.AddChild(urbanEvacuate);
		}

		public override void Tick()
		{
			if (selectionHash == world.Selection.Hash &&
				(world.WorldTick < nextUrbanRefresh || world.Selection.Actors.FirstOrDefault()?.TraitOrDefault<UrbanBuildingDetails>() == null))
				return;

			nextUrbanRefresh = world.WorldTick + 5;
			UpdateTooltip();
			selectionHash = world.Selection.Hash;
		}

		void HideTooltip()
		{
			widget.Bounds.X = Game.Renderer.Resolution.Width;
			widget.Bounds.Y = Game.Renderer.Resolution.Height;
		}

		void UpdateTooltip()
		{
			if (world.Selection.Actors.Count() == 0)
			{
				HideTooltip();
				return;
			}

			var actor = world.Selection.Actors.First();
			if (actor == null || actor.Info == null || actor.IsDead || !actor.IsInWorld || actor.Disposed)
			{
				HideTooltip();
				return;
			}

			var mapRules = world.Map.Rules;
			var actorIconWidget = widget.GetOrNull<Widget>("ACTOR_ICON");
			if (actorIconWidget is ActorIconCAWidget actorIcon)
				actorIcon.setActor(actor);
			else if (actorIconWidget is ActorIconWidget baseActorIcon)
			{
				baseActorIcon.GetActor = () => actor;
				baseActorIcon.GetActorInfo = () => actor?.Info;
				baseActorIcon.GetDisabled = () => false;
				baseActorIcon.RefreshIcons();
			}
			var nameLabel = widget.Get<LabelWidget>("NAME");
			var armorTypeLabel = widget.Get<LabelWidget>("ARMORTYPE");
			var armorTypeIcon = widget.Get<ImageWidget>("ARMORTYPE_ICON");
			var descLabel = widget.Get<LabelWidget>("DESC");
			var strengthsLabel = widget.Get<LabelWidget>("STRENGTHS");
			var weaknessesLabel = widget.Get<LabelWidget>("WEAKNESSES");
			var attributesLabel = widget.Get<LabelWidget>("ATTRIBUTES");
			var versusLabel = widget.Get<LabelWidget>("VERSUS");
			var versusNoneLabel = widget.Get<LabelWidget>("VSNONE");
			var effectVersusNoneLabel = widget.Get<LabelWidget>("EFFECTVSNONE");
			var versusLightLabel = widget.Get<LabelWidget>("VSLIGHT");
			var effectVersusLightLabel = widget.Get<LabelWidget>("EFFECTVSLIGHT");
			var versusHeavyLabel = widget.Get<LabelWidget>("VSHEAVY");
			var effectVersusHeavyLabel = widget.Get<LabelWidget>("EFFECTVSHEAVY");
			var versusReflectorLabel = widget.Get<LabelWidget>("VSREFLECTOR");
			var effectVersusReflectorLabel = widget.Get<LabelWidget>("EFFECTVSREFLECTOR");
			var versusWoodLabel = widget.Get<LabelWidget>("VSWOOD");
			var effectVersusWoodLabel = widget.Get<LabelWidget>("EFFECTVSWOOD");
			var versusConcreteLabel = widget.Get<LabelWidget>("VSCONCRETE");
			var effectVersusConcreteLabel = widget.Get<LabelWidget>("EFFECTVSCONCRETE");

			var font = Game.Renderer.Fonts[nameLabel.Font];
			var descFont = Game.Renderer.Fonts[descLabel.Font];
			var formatBuildTime = new CachedTransform<int, string>(time => WidgetUtils.FormatTime(time, world.Timestep));

			if (originalDescLabelHeight == -1)
				originalDescLabelHeight = descLabel.Bounds.Height;

			if (iconMargin == -1)
				iconMargin = armorTypeIcon.Bounds.X;

			descLabel.Bounds.Height = originalDescLabelHeight;

			var tooltip = actor.TraitsImplementing<Tooltip>().FirstOrDefault(Exts.IsTraitEnabled);
			var name = tooltip != null ? tooltip.Info.Name : actor.Info.Name;

			nameLabel.Text = name;

			var nameSize = font.Measure(name);

			armorTypeLabel = GetArmorTypeLabel(armorTypeLabel, armorTypeIcon, actor);
			var tooltipExtras = actor.TraitsImplementing<TooltipExtras>().FirstOrDefault(Exts.IsTraitEnabled);

			if (tooltipExtras != null)
			{
				var tooltipExtrasInfo = tooltipExtras.Info;
				SetExtrasLabel(strengthsLabel, tooltipExtrasInfo.Strengths, StrengthsTextColor);
				SetExtrasLabel(weaknessesLabel, tooltipExtrasInfo.Weaknesses, WeaknessesTextColor);
				SetExtrasLabel(attributesLabel, tooltipExtrasInfo.Attributes, AttributesTextColor);
				descLabel.Text = tooltipExtrasInfo.Description.Replace("\\n", "\n").Trim();
				versusLabel.Text = "";
				versusNoneLabel.Text = "";
				versusLightLabel.Text = "";
				versusHeavyLabel.Text = "";
				versusReflectorLabel.Text = "";
				versusWoodLabel.Text = "";
				versusConcreteLabel.Text = "";
				effectVersusNoneLabel.Text = "";
				effectVersusLightLabel.Text = "";
				effectVersusHeavyLabel.Text = "";
				effectVersusReflectorLabel.Text = "";
				effectVersusWoodLabel.Text = "";
				effectVersusConcreteLabel.Text = "";

				var armament = actor.TraitsImplementing<Armament>().FirstOrDefault(a => a.Info.Name == "primary");
				if (armament != null)
				{
					var weapon = armament.Weapon;
					if (weapon != null)
					{
						var dmgWarhead = weapon.Warheads.OfType<DamageWarhead>().FirstOrDefault();
						if (dmgWarhead != null)
						{
							var baseDamage = armament.Info.Damage ?? dmgWarhead.Damage;
							var firepowerModifiers = actor.TraitsImplementing<IFirepowerModifier>()
								.Select(m => m.GetFirepowerModifier(armament.Info.Name)).ToArray();
							var modifiedDamage = Util.ApplyPercentageModifiers(baseDamage, firepowerModifiers);
							var reloadModifiers = actor.TraitsImplementing<IReloadModifier>()
								.Select(m => m.GetReloadModifier(armament.Info.Name)).ToArray();
							var baseReload = armament.Info.ReloadDelay ?? weapon.ReloadDelay;
							var modifiedReload = Util.ApplyPercentageModifiers(baseReload, reloadModifiers);
							if (modifiedReload <= 0)
								modifiedReload = 1;
							var burstCount = weapon.Burst > 0 ? weapon.Burst : 1;
							var fireRate = burstCount * 25.0 / modifiedReload;
							var dps = (int)Math.Round((modifiedDamage / 100f) * fireRate);
							var baseRange = (armament.Info.Range ?? weapon.Range).Length;
							var rangeModifiers = actor.TraitsImplementing<IRangeModifier>()
								.Select(m => m.GetRangeModifier()).ToArray();
							var modifiedRange = Util.ApplyPercentageModifiers(baseRange, rangeModifiers);
							var range = modifiedRange / 1024f;
							versusLabel.Text += "\\nDamage/s: " + dps + " - ";
							versusLabel.Text += "Range: " + range.ToString("#.##") + "\\n\\nEffective versus:";
							if (dmgWarhead.Versus.ContainsKey("None")) {
								versusNoneLabel.Text += "Infantry: ";
								versusNoneLabel.TextColor = Color.LightSalmon;
								effectVersusNoneLabel.Text += GetEffectiveLabelText(dmgWarhead.Versus["None"], 70);
								effectVersusNoneLabel.TextColor = GetEffectiveLabelColor(dmgWarhead.Versus["None"], 70);
							}
							if (dmgWarhead.Versus.ContainsKey("Light")) {
								versusLightLabel.Text += "Light: ";
								versusLightLabel.TextColor = Color.Khaki;
								effectVersusLightLabel.Text += GetEffectiveLabelText(dmgWarhead.Versus["Light"], 70);
								effectVersusLightLabel.TextColor = GetEffectiveLabelColor(dmgWarhead.Versus["Light"], 70);
							}
							if (dmgWarhead.Versus.ContainsKey("Heavy")) {
								versusHeavyLabel.Text += "Heavy: ";
								versusHeavyLabel.TextColor = Color.Crimson;
								effectVersusHeavyLabel.Text += GetEffectiveLabelText(dmgWarhead.Versus["Heavy"], 60);
								effectVersusHeavyLabel.TextColor = GetEffectiveLabelColor(dmgWarhead.Versus["Heavy"], 60);
							}
							if ( dmgWarhead.Versus.ContainsKey("Reflector")) {
								versusReflectorLabel.Text += "Reflector: ";
								versusReflectorLabel.TextColor = Color.SkyBlue;
								effectVersusReflectorLabel.Text += GetEffectiveLabelText(dmgWarhead.Versus["Reflector"], 70);
								effectVersusReflectorLabel.TextColor = GetEffectiveLabelColor(dmgWarhead.Versus["Reflector"], 70);
							}
							if (dmgWarhead.Versus.ContainsKey("Wood")) {
								versusWoodLabel.Text += "Building: ";
								versusWoodLabel.TextColor = Color.IndianRed;
								effectVersusWoodLabel.Text += GetEffectiveLabelText(dmgWarhead.Versus["Wood"], 60);
								effectVersusWoodLabel.TextColor = GetEffectiveLabelColor(dmgWarhead.Versus["Wood"], 60);
							}
							if (dmgWarhead.Versus.ContainsKey("Concrete")) {
								versusConcreteLabel.Text += "Fortified: ";
								versusConcreteLabel.TextColor = Color.Gray;
								effectVersusConcreteLabel.Text += GetEffectiveLabelText(dmgWarhead.Versus["Concrete"], 40);
								effectVersusConcreteLabel.TextColor = GetEffectiveLabelColor(dmgWarhead.Versus["Concrete"], 40);
							}
							versusLabel.Text = versusLabel.Text.Replace("\\n", "\n");
						}
					}
				}
			}
			else
			{
				SetExtrasLabel(strengthsLabel, string.Empty, StrengthsTextColor);
				SetExtrasLabel(weaknessesLabel, string.Empty, WeaknessesTextColor);
				SetExtrasLabel(attributesLabel, string.Empty, AttributesTextColor);
				descLabel.Text = "";
				versusLabel.Text = "";
				versusNoneLabel.Text = "";
				versusLightLabel.Text = "";
				versusHeavyLabel.Text = "";
				versusReflectorLabel.Text = "";
				versusWoodLabel.Text = "";
				versusConcreteLabel.Text = "";
				effectVersusNoneLabel.Text = "";
				effectVersusLightLabel.Text = "";
				effectVersusHeavyLabel.Text = "";
				effectVersusReflectorLabel.Text = "";
				effectVersusWoodLabel.Text = "";
				effectVersusConcreteLabel.Text = "";
			}

			var armorTypeSize = armorTypeLabel.Text != "" ? font.Measure(armorTypeLabel.Text) : new int2(0, 0);
			armorTypeIcon.Visible = armorTypeSize.Y > 0;
			armorTypeLabel.Bounds.Y = armorTypeIcon.Bounds.Y;


			if (descLabel.Text == "")
			{
				var buildable = actor.Info.TraitInfoOrDefault<BuildableInfo>();

				if (buildable != null && !string.IsNullOrEmpty(buildable.Description))
				{
					descLabel.Text = buildable.Description.Replace("\\n", "\n");
				}
			}

			var urbanDetails = actor.TraitOrDefault<UrbanBuildingDetails>();
			descLabel.Bounds.Y = urbanDetails == null ? originalDescLabelY : 32;
			if (actorIconWidget != null) actorIconWidget.Visible = urbanDetails == null;
			if (urbanDetails != null) descLabel.Text = urbanDetails.Describe(world.LocalPlayer);
			var descSize = descLabel.Text != "" ? descFont.Measure(descLabel.Text) : new int2(0, 0);

			descLabel.Bounds.Width = descSize.X;
			descLabel.Bounds.Height = descSize.Y;

			var strengthsSize = strengthsLabel.Text != "" ? descFont.Measure(strengthsLabel.Text) : new int2(0, 0);
			var weaknessesSize = weaknessesLabel.Text != "" ? descFont.Measure(weaknessesLabel.Text) : new int2(0, 0);
			var attributesSize = attributesLabel.Text != "" ? descFont.Measure(attributesLabel.Text) : new int2(0, 0);
			var versusSize = versusLabel.Text != "" ? descFont.Measure(versusLabel.Text) : new int2(0, 0);
			var versusNoneSize = versusNoneLabel.Text != "" ? descFont.Measure(versusNoneLabel.Text) : new int2(0, 0);
			var versusLightSize = versusLightLabel.Text != "" ? descFont.Measure(versusLightLabel.Text) : new int2(0, 0);
			var versusHeavySize = versusHeavyLabel.Text != "" ? descFont.Measure(versusHeavyLabel.Text) : new int2(0, 0);
			var versusReflectorSize = versusReflectorLabel.Text != "" ? descFont.Measure(versusReflectorLabel.Text) : new int2(0, 0);
			var versusWoodSize = versusWoodLabel.Text != "" ? descFont.Measure(versusWoodLabel.Text) : new int2(0, 0);
			var versusConcreteSize = versusConcreteLabel.Text != "" ? descFont.Measure(versusConcreteLabel.Text) : new int2(0, 0);

			// use textspacing for adjusting line positions of description and tooltipextras
			var textSpacing = descLabel.Bounds.Height + descLabel.Bounds.Y + 5;
			strengthsLabel.Bounds.Y = textSpacing;
			textSpacing += strengthsSize.Y;
			weaknessesLabel.Bounds.Y = textSpacing;
			textSpacing += weaknessesSize.Y;
			attributesLabel.Bounds.Y = textSpacing;
			textSpacing += attributesSize.Y;

			// reset textSpacing for effectivity table
			textSpacing = versusLabel.Bounds.Y;
			versusLabel.Bounds.Y = textSpacing;
			textSpacing += versusSize.Y;
			versusNoneLabel.Bounds.Y = textSpacing;
			effectVersusNoneLabel.Bounds.Y = textSpacing;
			textSpacing += versusNoneSize.Y;
			versusLightLabel.Bounds.Y = textSpacing;
			effectVersusLightLabel.Bounds.Y = textSpacing;
			textSpacing += versusLightSize.Y;
			versusHeavyLabel.Bounds.Y = textSpacing;
			effectVersusHeavyLabel.Bounds.Y = textSpacing;
			textSpacing += versusHeavySize.Y;
			versusReflectorLabel.Bounds.Y = textSpacing;
			effectVersusReflectorLabel.Bounds.Y = textSpacing;
			textSpacing += versusReflectorSize.Y;
			versusWoodLabel.Bounds.Y = textSpacing;
			effectVersusWoodLabel.Bounds.Y = textSpacing;
			textSpacing += versusWoodSize.Y;
			versusConcreteLabel.Bounds.Y = textSpacing;
			effectVersusConcreteLabel.Bounds.Y = textSpacing;
			textSpacing += versusConcreteSize.Y;

			var leftWidth = new[] { nameSize.X, descSize.X, strengthsSize.X, weaknessesSize.X, attributesSize.X, versusSize.X }.Aggregate(Math.Max);
			var rightWidth = new[] { armorTypeSize.X }.Aggregate(Math.Max);

			armorTypeIcon.Bounds.X = leftWidth + 2 * nameLabel.Bounds.X;
			armorTypeLabel.Bounds.X = armorTypeIcon.Bounds.Right + iconMargin;
			widget.Bounds.Width = leftWidth + rightWidth + 3 * nameLabel.Bounds.X + armorTypeIcon.Bounds.Width + iconMargin;

			// Set the bottom margin to match the left margin
			var leftHeight = attributesLabel.Bounds.Bottom + attributesSize.Y + 5;

			// Set the bottom margin to match the top margin
			var rightHeight = armorTypeIcon.Bounds.Bottom;
			widget.Bounds.Height = Math.Max(leftHeight, rightHeight);
			if (urbanEvacuate.IsVisible())
			{
				urbanEvacuate.Bounds.Y = widget.Bounds.Height;
				widget.Bounds.Height += urbanEvacuate.Bounds.Height + 8;
				widget.Bounds.Width = Math.Max(widget.Bounds.Width, urbanEvacuate.Bounds.Right + 9);
			}
			widget.Bounds.X = X;
			widget.Bounds.Y = Y - widget.Bounds.Height;
		}

		static void SetExtrasLabel(LabelWidget label, string value, Color color)
		{
			var textValue = string.Empty;

			if (!string.IsNullOrEmpty(value))
			{
				var localized = FluentProvider.TryGetMessage(value, out var message) ? message : value;
				textValue = TooltipExtrasFormatter.NormalizeBulletString(localized);
			}

			label.Text = textValue;
			label.TextColor = color;
			label.Visible = textValue.Length > 0;
			}

Color GetEffectiveLabelColor(int effectValue, int neutralValue) {
			if (effectValue >= neutralValue * 2)
				return Color.Green;
			else if (effectValue >= neutralValue * 1.33)
				return Color.Aquamarine;
			else if (effectValue <= neutralValue * 0.5)
				return Color.Red;
			else if (effectValue <= neutralValue * 0.75)
				return Color.OrangeRed;
			else
				return Color.LightGray;
		}

		String GetEffectiveLabelText(int effectValue, int neutralValue) {
			return $"{effectValue}%";
			/* // In the past there was text instead of just raw %
			if (effectValue >= neutralValue * 2)
				return "It's super effective!";
			else if (effectValue >= neutralValue * 1.33)
				return "effective";
			else if (effectValue <= neutralValue * 0.5)
				return "very low effectivenss.";
			else if (effectValue <= neutralValue * 0.75)
				return "not effective";
			else
				return "ok";
			*/
		}

		LabelWidget GetArmorTypeLabel(LabelWidget armorTypeLabel, ImageWidget armorTypeIcon, Actor actor)
		{
			var armor = actor.Info.TraitInfos<ArmorInfo>().FirstOrDefault();
			armorTypeLabel.Text = armor != null ? armor.Type : "";

			// We also display Health in addition
			var healthInfo = actor.Info.TraitInfos<HealthInfo>().FirstOrDefault();
			var healthTrait = actor.TraitOrDefault<Health>();
			var baseHp = healthTrait?.MaxHP ?? healthInfo?.HP ?? 0;
			var effectiveHp = CalculateEffectiveMaxHp(actor, baseHp);
			var healthDisplay = baseHp > 0 ? Math.Max(1, (int)Math.Round(effectiveHp / 100f)) : 0;
			var healthText = baseHp > 0 ? " - HP: " + healthDisplay : "";

			switch (armorTypeLabel.Text)
			{
				case "None":
					armorTypeLabel.Text = "Infantry"+healthText;
					armorTypeLabel.TextColor = Color.LightSalmon;
					armorTypeIcon.ImageName = "armor-infantry";
					break;

				case "Light":
					armorTypeLabel.Text += healthText;
					armorTypeLabel.TextColor = Color.Khaki;
					armorTypeIcon.ImageName = "armor-light";
					break;

				case "Reflector":
					armorTypeLabel.Text += healthText;
					armorTypeLabel.TextColor = Color.SkyBlue;
					armorTypeIcon.ImageName = "armor-reflector";
					break;

				case "Heavy":
					armorTypeLabel.Text += healthText;
					armorTypeLabel.TextColor = Color.Crimson;
					armorTypeIcon.ImageName = "armor-heavy";
					break;

				case "Concrete":
					armorTypeLabel.Text = "Fortified"+healthText;
					armorTypeLabel.TextColor = Color.Gray;
					armorTypeIcon.ImageName = "armor-concrete";
					break;

				case "Wood":
					armorTypeLabel.Text = "Building"+healthText;
					armorTypeLabel.TextColor = Color.IndianRed;
					armorTypeIcon.ImageName = "armor-wood";
					break;

				case "Brick":
					armorTypeLabel.Text = "Wall"+healthText;
					armorTypeLabel.TextColor = Color.RosyBrown;
					break;

				default:
					armorTypeLabel.Text = "";
					break;
			}

			return armorTypeLabel;
		}

		static float CalculateEffectiveMaxHp(Actor actor, int baseHp)
		{
			if (baseHp <= 0)
				return 0;

			var playerActor = actor.Owner != null ? actor.Owner.PlayerActor : null;
			var actorModifiers = actor.TraitsImplementing<IDamageModifier>().Select(dm => dm.GetDamageModifier(null, PreviewDamage));
			var playerModifiers = playerActor != null
				? playerActor.TraitsImplementing<IDamageModifier>().Select(dm => dm.GetDamageModifier(null, PreviewDamage))
				: Enumerable.Empty<int>();

			var combined = actorModifiers.Concat(playerModifiers).Where(m => m != 100).ToArray();
			if (combined.Length == 0)
				return baseHp;

			var damagePercent = Util.ApplyPercentageModifiers(100, combined);
			if (damagePercent <= 0)
				return baseHp;

			return baseHp * 100f / damagePercent;
		}
	}
}
