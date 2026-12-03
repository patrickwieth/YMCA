using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using OpenRA.FileFormats;
using OpenRA.Graphics;
using static OpenRA.Mods.CA.MapGeneration.UrbanCityRuntime;

namespace OpenRA.Mods.CA.MapGeneration
{
	// Native serializer/rasterizer for the shared planner. Art is copied at native
	// size from the embedded, source-reviewed kit; no runtime toolchain is needed.
	sealed class UrbanCityExporter
	{
		readonly Layout p;
		readonly Kit kit = Assets;
		readonly Dictionary<string, byte[]> files = new(StringComparer.Ordinal);
		readonly StringBuilder actors = new(), rules = new(), sequences = new();
		int actorIndex;
		readonly int width, height;
		static string F(double value) => value.ToString(CultureInfo.InvariantCulture);
		string Coord(int u, int v) => $"{(p.Reflected ? v : u) + p.Size / 2 + 8},{(p.Reflected ? u : v) - p.Size / 2}";
		static byte[] ReflectPixels(byte[] source, int width, int height)
		{
			var result = new byte[source.Length];
			for (var y = 0; y < height; y++) for (var x = 0; x < width; x++)
				Buffer.BlockCopy(source, (y * width + x) * 4, result, (y * width + width - 1 - x) * 4, 4);
			return result;
		}
		void Actor(string type, int u, int v, string owner = "Neutral") => actors.Append($"\tActor{actorIndex++}: {type}\n\t\tOwner: {owner}\n\t\tLocation: {Coord(u, v)}\n");
		void Sprite(string id, string filename, double x, double y, string body, int z = 0, string palette = "terrain", double scale = 1)
		{
			rules.Append($"{id.ToUpperInvariant()}:\n\tAlwaysVisible:\n{body}\tRenderSprites:\n\t\tImage: {id}\n\t\tPalette: {palette}\n\tWithSpriteBody:\n\tBodyOrientation:\n\t\tQuantizedFacings: 1\n");
			sequences.Append($"{id}:\n\tidle:\n\t\tFilename: {filename}\n\t\tLength: 1\n\t\tOffset: {F(x)},{F(y)}\n\t\tZOffset: {z}\n\t\tScale: {F(scale)}\n");
		}
		public UrbanCityExporter(MapPlan plan)
		{
			p = plan.UrbanCity ?? throw new InvalidDataException("Missing Urban layout");
			width = p.Size + 8; height = p.Size * 2 + 16;
		}
		public string Export(MapGenerationOptions options, string outputDirectory, bool temporary)
		{
			var count = width * height;
			var bin = new byte[17 + count * 6];
			using (var stream = new MemoryStream(bin)) using (var w = new BinaryWriter(stream))
			{ w.Write((byte)2); w.Write((ushort)width); w.Write((ushort)height); w.Write(17u); w.Write((uint)(17 + count * 3)); w.Write((uint)(17 + count * 4)); }
			var resourceCells = p.Resources.Select(a => (a[0], a[1])).ToHashSet();
			for (var x = 0; x < width; x++) for (var y = 0; y < height; y++)
				{
					var (u, v) = Logical(p, x, y); var i = x * height + y;
					var wet = Water(p, u, v); var tile = wet ? 4501 : 4500;
					bin[17 + i * 3] = (byte)tile; bin[18 + i * 3] = (byte)(tile >> 8);
					bin[19 + i * 3] = wet ? (byte)0 : (byte)(((uint)(x * 13 + y * 7) + p.Seed) % 16);
					if (resourceCells.Contains((u, v))) { bin[17 + count * 4 + i * 2] = 3; bin[18 + count * 4 + i * 2] = 12; }
				}
			Ground(resourceCells);
			files["art/winter-trees.pal"] = kit.Files["art/winter-trees.pal"];
			for (var i = 0; i < 2; i++)
			{
				var image = $"art/winter-tree-{i}.win";
				files[image] = kit.Files[image];
				Sprite($"urban.runtime.tree.{i}", image, 0, 0, "\tImmobile:\n\t\tOccupiesSpace: true\n", 0, "urban-winter-trees");
			}
			foreach (var tree in p.Trees) Actor($"urban.runtime.tree.{tree.Variant}", tree.U, tree.V);
			var registered = new Dictionary<string, string>(StringComparer.Ordinal);
			foreach (var o in p.Objects)
			{
				var signature = $"{o.Asset}:{o.Mirrored}:{o.Width}:{o.Height}";
				if (!registered.TryGetValue(signature, out var id))
				{
					id = "urban.runtime.object." + registered.Count;
					var cut = kit.Assets.Single(a => a.Id == o.Asset);
					var mirrored = o.Mirrored ^ (p.Reflected && (o.Entrance != null || cut.Category.StartsWith("courtyard", StringComparison.Ordinal) || cut.Category == "river-prop" || cut.Category == "service-vehicle" || cut.Category == "park-furniture"));
					var objectWidth = p.Reflected ? o.Height : o.Width;
					var objectHeight = p.Reflected ? o.Width : o.Height;
					var image = "art/" + o.Asset + (mirrored ? ".mirror" : "") + ".png";
					files[image] = kit.Files[image];
					var pumpjack = o.Asset == "soviet-oil-pumpjack" || o.Asset == "soviet-oil-pumpjack-yard";
					var refinery = o.Asset == "soviet-compact-refinery" || o.Asset == "soviet-refinery-powerhouse" || o.Asset == "urban-refinery-plant";
					var commerce = o.Asset == "urban-konsum" || o.Asset == "urban-supermarket" || o.Asset == "urban-weekly-market" || o.Asset == "urban-market-hall";
					var kind = o.Entrance == null ? null : kit.BuildingNames[o.Asset];
					var income = o.Asset == "soviet-district-bank" ? 25 : pumpjack ? 20 : refinery ? 30 : commerce ? 10 : 0;
					var body = "\tImmobile:\n\t\tOccupiesSpace: " + (cut.Category == "parked-vehicle" || cut.Category == "service-vehicle" || cut.Category == "park-furniture" ? "true" : "false") + "\n";
					if (cut.Category.StartsWith("courtyard", StringComparison.Ordinal))
						body = $"\tBuilding:\n\t\tDimensions: {objectWidth},{objectHeight}\n\t\tFootprint: {string.Join(" ", Enumerable.Repeat(new string('x', objectWidth), objectHeight))}\n";
					if (o.Entrance != null)
					{
						body = $"\tBuilding:\n\t\tDimensions: {objectWidth},{objectHeight}\n\t\tFootprint: {string.Join(" ", Enumerable.Repeat(new string('x', objectWidth), objectHeight))}\n\tHealth:\n\t\tHP: 100000\n\tHitShape:\n\tTooltip:\n\t\tName: {kind}\n\tSelectable:\n\tSelectionDecorations:\n\tTargetable:\n\t\tTargetTypes: Ground, Structure\n\tUrbanBuildingDetails:\n\t\tKind: {kind}\n";
						if (income == 0 && string.IsNullOrEmpty(o.CivicRole) && o.District != "industrial") body += "\t\tNeighborhoodContributor: true\n";
						if (income == 0 && string.IsNullOrEmpty(o.CivicRole)) body += "\tInherits@URBAN-GARRISON: ^URBAN-CIVILIAN-GARRISON\n";
						if (income != 0) body += $"\tMustBeDestroyed:\n\tUrbanIncomeBuilding:\n\t\tCapacity: {(commerce ? 4 : 6)}\n\t\tIncome: {income}\n{(income == 25 ? kit.Text("bank-neighborhood.yaml") : "")}\t\tIncomeMilliseconds: 5000\n\t\tCombatMilliseconds: 4000\n\tWithIdleOverlay@URBAN-FLAG:\n\t\tImage: ctflag\n\t\tSequence: idle\n\t\tPalette: player\n\t\tIsPlayerPalette: true\n\t\tOffset: 0,724,0\n\t\tRequiresCondition: urban-occupied\n";
					}
					if (o.Entrance != null && (income != 0 || string.IsNullOrEmpty(o.CivicRole)))
					{
						var flagOffset = "0,0," + (int)Math.Floor(Math.Max(0, cut.Ground_in_cutout[1] - 8) * 1448.0 / 64 + .5);
						if (income != 0) body = body.Replace("Offset: 0,724,0", "Offset: " + flagOffset, StringComparison.Ordinal);
						else body += "\tWithIdleOverlay@URBAN-FLAG:\n\t\tOffset: " + flagOffset + "\n";
					}
					Sprite(id, image, cut.Size[0] / 2.0 - (mirrored ? cut.Size[0] - cut.Ground_in_cutout[0] : cut.Ground_in_cutout[0]), cut.Size[1] / 2.0 - cut.Ground_in_cutout[1], body, scale: cut.Category == "service-vehicle" ? .5 : 1);
					registered.Add(signature, id);
				}
				Actor(id, o.U, o.V);
			}
			var bridge = kit.Assets.Single(a => a.Id == "urban-stone-road-bridge");
			files["art/bridge.png"] = kit.Files["art/urban-stone-road-bridge.png"];
			if (p.Reflected)
			{
				using var bridgeStream = new MemoryStream(files["art/bridge.png"]);
				var bridgeImage = new Png(bridgeStream);
				files["art/bridge.png"] = new Png(ReflectPixels(bridgeImage.Data, bridgeImage.Width, bridgeImage.Height), SpriteFrameType.Rgba32, bridgeImage.Width, bridgeImage.Height).Save();
			}
			Sprite("urban.runtime.bridge", "art/bridge.png", (p.Reflected ? -1 : 1) * (bridge.Size[0] / 2.0 - bridge.Ground_in_cutout[0]), bridge.Size[1] / 2.0 - bridge.Ground_in_cutout[1], $"\tBuilding:\n\t\tDimensions: {(p.Reflected ? "3,1" : "1,3")}\n\t\tFootprint: {(p.Reflected ? "===" : "= = =")}\n\tHealth:\n\t\tHP: 100000\n\tHitShape:\n\tGroundLevelBridge:\n\t\tTerrainType: Clear\n\t\tType: UrbanRuntimeBridge\n");
			foreach (var u in p.Crossings) Actor("urban.runtime.bridge", u, p.River - 1);
			Quays();
			var players = new StringBuilder();
			for (var i = 0; i < p.Players; i++)
			{
				players.Append($"\tPlayerReference@Multi{i}:\n\t\tName: Multi{i}\n\t\tPlayable: True\n\t\tFaction: russia\n\t\tLockFaction: True\n\t\tTeam: {(i < (p.Players + 1) / 2 ? 1 : 2)}\n\t\tLockTeam: True\n\t\tSpawn: {i + 1}\n\t\tLockSpawn: True\n");
				Actor("mpspawn", p.Starts[i][0], p.Starts[i][1]);
			}
			var world = "World:\n\tUrbanSaveMapRetention:\n\tPaletteFromFile@URBANWINTERTREES:\n\t\tName: urban-winter-trees\n\t\tFilename: art/winter-trees.pal\n\t\tShadowIndex: 4\n\t-CrateSpawner:\n\t-RubberduckMaterialTransitions:\n\tSpawnStartingUnits:\n\t\tStartingUnitsClass: urban-runtime\n\t\tDropdownLocked: true\n\tStartingUnits@URBAN:\n\t\tClass: urban-runtime\n\t\tClassName: Urban\n\t\tFactions: russia\n\t\tBaseActor: mcv.soviet\n\t\tSupportActors: urban.probe.0,urban.infantry.rifle,urban.infantry.rifle,urban.infantry.flame,urban.infantry.rocket\n\t\tSupportProxyActors: soviet.dummy\n\t\tInnerSupportRadius: 1\n\t\tOuterSupportRadius: 3\nPlayer:\n\tUrbanEvacuationOrders:\n";
			Text("map.yaml", $"# Urban runtime kit: {kit.Fingerprint}\nMapFormat: 12\nRequiresMod: ca\nTitle: Tactical Urban {p.Players}P / Seed {options.Seed}\nAuthor: YMCA procedural map generator\nTileset: RUBBERDUCK-TEMPERATE\nMapSize: {width},{height}\nBounds: 2,2,{width - 4},{height - 4}\nVisibility: Lobby\nCategories: Conquest, Tactical, Generated Urban\nPlayers:\n\tPlayerReference@Neutral:\n\t\tName: Neutral\n\t\tOwnsWorld: True\n\t\tNonCombatant: True\n\t\tFaction: russia\n\tPlayerReference@Creeps:\n\t\tName: Creeps\n\t\tNonCombatant: True\n\t\tFaction: russia\n{players}Actors:\n{actors}Rules: urban-rules.yaml\nSequences: urban-sequences.yaml\n");
			Text("urban-rules.yaml", world.Replace("Player:\n", "Player:\n" + kit.Text("bot-player.yaml"), StringComparison.Ordinal) + rules + kit.Text("garrisons.yaml") + kit.Text("units.yaml")); Text("urban-sequences.yaml", sequences.ToString());
			Text("urban-plan.json", p.SourceJson); Text("urban-recipe.json", GeneratedMapRecipe.Encode(options));
			files["map.bin"] = bin; files["map.png"] = Preview(resourceCells);
			Directory.CreateDirectory(outputDirectory);
			var path = Path.Combine(outputDirectory, temporary ? TemporaryGeneratedMapFiles.NewFilename() : $"urban-{p.Players}-{options.Seed}.oramap");
			using var output = new FileStream(path, FileMode.CreateNew, FileAccess.Write);
			using var zip = new ZipArchive(output, ZipArchiveMode.Create);
			foreach (var pair in files.OrderBy(f => f.Key, StringComparer.Ordinal))
			{
				var entry = zip.CreateEntry(pair.Key, CompressionLevel.Optimal); entry.LastWriteTime = new DateTimeOffset(2000, 1, 1, 0, 0, 0, TimeSpan.Zero);
				using var target = entry.Open(); target.Write(pair.Value);
			}
			return path;
		}
		void Text(string name, string value) => files[name] = Encoding.UTF8.GetBytes(value);
		void Quays()
		{
			using var stream = new MemoryStream(kit.Files["art/urban-quay-wall-run.png"]);
			var source = new Png(stream);
			for (var bank = 0; bank < 2; bank++) for (var half = 0; half < 2; half++)
				{
					var data = new byte[32 * 62 * 4];
					for (var y = 0; y < 62; y++) for (var x = 0; x < 32; x++)
						{
							Buffer.BlockCopy(source.Data, (y * 64 + x + half * 32) * 4, data, (y * 32 + x) * 4, 4);
							if (bank == 1 && y > (x + half * 32) / 2.0 + 8) data[(y * 32 + x) * 4 + 3] = 0;
						}
					var id = $"urban.runtime.quay.{bank}.{half}"; var file = "art/" + id + ".png";
					files[file] = new Png(p.Reflected ? ReflectPixels(data, 32, 62) : data, SpriteFrameType.Rgba32, 32, 62).Save();
					Sprite(id, file, (p.Reflected ? -1 : 1) * (half * 32 - 16), 39, "\tImmobile:\n\t\tOccupiesSpace: false\n");
					for (var u = p.RiverReach[0]; u < p.RiverReach[1]; u++) if (!p.Crossings.Any(c => Math.Abs(u + half * .5 + .25 - c) < .5)) Actor(id, u, p.River + (bank == 0 ? -2 : 1));
				}
		}
		byte[] Preview(HashSet<(int, int)> resources)
		{
			var w = 2 * (width - 4) - 1; var h = height - 4; var data = new byte[w * h * 4];
			var buildings = new HashSet<(int, int)>();
			var courts = new HashSet<(int, int)>();
			foreach (var o in p.Objects.Where(o => o.Asset.StartsWith("urban-court-", StringComparison.Ordinal)))
				for (var u = o.U; u < o.U + o.Width; u++) for (var v = o.V; v < o.V + o.Height; v++) courts.Add((u, v));
			var trees = p.Trees.Select(t => (t.U, t.V)).ToHashSet();
			foreach (var o in p.Objects.Where(o => o.Entrance != null)) for (var u = o.U; u < o.U + o.Width; u++) for (var v = o.V; v < o.V + o.Height; v++) buildings.Add((u, v));
			for (var y = 0; y < h; y++) for (var x = 0; x < width - 4; x++)
				{
					var (u, v) = Logical(p, x + 2, y + 2);
					var color = resources.Contains((u, v)) ? new byte[] { 94, 153, 64, 255 } : buildings.Contains((u, v)) ? new byte[] { 122, 103, 92, 255 } : courts.Contains((u, v)) ? new byte[] { 139, 147, 126, 255 } : trees.Contains((u, v)) ? new byte[] { 91, 109, 99, 255 } : Road(p, u, v) ? new byte[] { 89, 89, 91, 255 } : Water(p, u, v) ? new byte[] { 52, 83, 108, 255 } : IsUrbanTerrain(p, u, v) ? new byte[] { 164, 160, 151, 255 } : new byte[] { 218, 224, 226, 255 };
					for (var dx = -1; dx <= 0; dx++) { var px = 2 * x + (y & 1) + dx; if (px >= 0 && px < w) Buffer.BlockCopy(color, 0, data, (y * w + px) * 4, 4); }
				}
			return new Png(data, SpriteFrameType.Rgba32, w, h).Save();
		}
		List<(int X, int Y, Png Image)> GroundDecals()
		{
			var result = new List<(int, int, Png)>();
			var images = new Dictionary<string, Png>();
			void Add(string name, double u, double v)
			{
				var cut = kit.Assets.Single(a => a.Id == name);
				if (!images.TryGetValue(name, out var image))
				{
					using var stream = new MemoryStream(kit.Files["art/" + name + ".png"]);
					image = new Png(stream);
					if (p.Reflected) image = new Png(ReflectPixels(image.Data, image.Width, image.Height), SpriteFrameType.Rgba32, image.Width, image.Height);
					images.Add(name, image);
				}
				if (p.Reflected) (u, v) = (v, u);
				var anchorX = p.Reflected ? cut.Size[0] - cut.Ground_in_cutout[0] : cut.Ground_in_cutout[0];
				result.Add(((int)Math.Floor((u - v + p.Size + 8) * 64 - anchorX + .5),
					(int)Math.Floor((u + v + 8) * 32 - cut.Ground_in_cutout[1] + .5), image));
			}
			foreach (var street in p.Streets.Where(s => s.Axis == "u" && s.Tier == "arterial" && s.Fixed >= 12 && s.Fixed <= p.Size - 12))
				for (double u = 12; u < p.Size - 12; u += .5)
				{
					var v = street.Fixed;
					if (!Road(p, u, v) || !IsUrbanTerrain(p, u, v)) continue;
					if (!p.Columns.Any(c => Math.Abs(u - c) < .7)) Add("street-yellow-dash-fall", u, v);
				}
			foreach (var u in p.Crossings) for (double v = 12; v < p.Size - 12; v += .5)
				{
					if (Math.Abs(v - p.River) < 2 || !Road(p, u, v) || !IsUrbanTerrain(p, u, v)) continue;
					if (!p.Rows.Any(r => Math.Abs(v - r) < .7)) Add("street-yellow-dash-rise", u, v);
				}
			var worn = new HashSet<(int, int)>();
			foreach (var s in p.Streets)
				for (var t = Math.Max(0, s.Start); t <= Math.Min(p.Size - 1, s.End); t++)
				{
					var u = s.Axis == "u" ? t : s.Fixed; var v = s.Axis == "u" ? s.Fixed : t;
					if (!IsUrbanTerrain(p, u, v) || Water(p, u, v) || worn.Contains((u, v)) || SnowHash(p.Seed ^ 0x6197u, u, v) >= .29) continue;
					Add(s.Axis == "u" ? "bridge-asphalt-crack-a" : "bridge-asphalt-crack-b", u + .12, v + .1);
					worn.Add((u, v));
				}
			return result;
		}
		// Must match UrbanGroundGeometry.ts. Masks reveal the native winter terrain;
		// no source building/landscape pixels are recolored.
		static double SnowHash(uint seed, int x, int y)
		{
			unchecked
			{
				var h = (uint)(x * 73856093) ^ (uint)(y * 19349663) ^ seed;
				h = (h ^ (h >> 16)) * 0x7feb352du;
				h = (h ^ (h >> 15)) * 0x846ca68bu;
				return (h ^ (h >> 16)) / 4294967295.0;
			}
		}
		static double SnowNoise(uint seed, double u, double v)
		{
			var x = (int)Math.Floor(u); var y = (int)Math.Floor(v);
			var fx = u - x; var fy = v - y;
			var tx = fx * fx * (3 - 2 * fx); var ty = fy * fy * (3 - 2 * fy);
			var a = SnowHash(seed, x, y); var b = SnowHash(seed, x + 1, y);
			var c = SnowHash(seed, x, y + 1); var d = SnowHash(seed, x + 1, y + 1);
			var top = a + (b - a) * tx; var bottom = c + (d - c) * tx;
			return top + (bottom - top) * ty;
		}
		static double RuralRoadHalfWidth(uint seed, double u, double v)
		{
			return .29 + (SnowNoise(seed ^ 0x36a9u, u * 1.1, v * 1.1) - .5) * .12;
		}
		static double FarmPathDistance(double x, double y, bool w, bool e, bool n, bool s)
		{
			if ((w ? 1 : 0) + (e ? 1 : 0) + (n ? 1 : 0) + (s ? 1 : 0) == 2 && w != e && n != s)
			{
				var a = x * (e ? 1 : -1); var b = y * (s ? 1 : -1); const double r = .24;
				if (a < r && b < r) return Math.Abs(Math.Sqrt((a - r) * (a - r) + (b - r) * (b - r)) - r);
				return Math.Min(a >= r ? Math.Abs(b) : double.PositiveInfinity, b >= r ? Math.Abs(a) : double.PositiveInfinity);
			}
			return Math.Min((x < 0 ? w : e) ? Math.Abs(y) : double.PositiveInfinity, (y < 0 ? n : s) ? Math.Abs(x) : double.PositiveInfinity);
		}
		static bool SnowPixelVisible(uint seed, double u, double v, double cover)
		{
			var threshold = .08 + .84 * (SnowNoise(seed ^ 0x2a71u, u * 3.1, v * 3.1) * .65 + SnowNoise(seed ^ 0x19b3u, u * 13, v * 13) * .35);
			return cover >= threshold;
		}
		// Contiguous 128x16 native cuts, confined to the donor's walking surface.
		static (int, int) SidewalkSample(uint seed, int gx, int gy, bool alongU)
		{
			var a = (gx + 2 * gy) / 2.0; var b = (-gx + 2 * gy) / 2.0;
			var along = alongU ? a : b; var across = alongU ? b : a;
			var panel = (int)Math.Floor(along / 128); var band = (int)Math.Floor(across / 16);
			var variant = (int)Math.Floor(SnowHash(seed ^ 0x4ab1u, panel, band) * 16777216) % 10;
			var su = along - panel * 128; var sv = across - band * 16;
			if (SnowHash(seed ^ 0x153bu, panel, band) > .5) { su = 128 - su; sv = 16 - sv; }
			su += 8 + 4 * (variant % 5); sv += 2 + 4 * (variant / 5);
			return ((int)(100 + su - sv), (int)(38 + (su + sv) / 2));
		}
		static double CityShoulderSnow(uint seed, double u, double v, double edge)
		{
			var width = .045 + SnowNoise(seed ^ 0x6a21u, u * .65, v * .65) * .035 +
				SnowNoise(seed ^ 0x3971u, u * 2.7, v * 2.7) * .12 + SnowNoise(seed ^ 0x5319u, u * 7.1, v * 7.1) * .02;
			return Math.Max(0, Math.Min(1, (width - edge) / .035));
		}
		static bool RuralRoadFlip(uint seed, double along, int fixedCoordinate) => SnowHash(seed ^ 0x1597u, (int)Math.Floor(along / 3), fixedCoordinate) > .5;
		static double RuralRoadSnowCover(uint seed, double along, double cross)
		{
			var field = SnowNoise(seed ^ 0x61b9u, along * .32, cross * 2);
			var drift = SnowNoise(seed ^ 0x321du, along * 1.1, cross * 5);
			var rutOffset = .13 + (SnowNoise(seed ^ 0x5721u, along * .6, 0) - .5) * .045;
			var rut = Math.Max(0, 1 - Math.Abs(Math.Abs(cross) - rutOffset) / .055);
			var center = Math.Max(0, 1 - Math.Abs(cross) / .085);
			var shoulder = Math.Max(0, Math.Min(1, (Math.Abs(cross) - .19) / .12));
			return Math.Min(.72, (center * (.08 + field * .48) + shoulder * (.12 + drift * .55) + Math.Max(0, field - .57) * .7) * (1 - rut * .9));
		}
		static double WinterPatchCover(uint seed, double u, double v, double streetDistance, double edgeDistance)
		{
			if (streetDistance <= .62) return 0;
			var field = SnowNoise(seed ^ 0x7139u, u * .55, v * .55) * .8 +
				SnowNoise(seed ^ 0x51a7u, u * 1.7, v * 1.7) * .17 + SnowNoise(seed, u * 5, v * 5) * .03;
			var threshold = .58 + Math.Max(0, .95 - streetDistance) * .6 - Math.Max(0, 1 - edgeDistance / .65) * .65;
			return Math.Max(0, Math.Min(1, (field - threshold) / .012));
		}
		static double WinterBoundaryCover(uint seed, double u, double v, double signedDistance)
		{
			var drift = (SnowNoise(seed ^ 0x4b19u, u * .8, v * .8) * .8 +
				SnowNoise(seed ^ 0x1283u, u * 2.4, v * 2.4) * .2 - .5) * .85;
			return Math.Max(0, Math.Min(1, (signedDistance + drift) / .025 + .5));
		}
		static double RuralDirtCover(uint seed, double u, double v, double[][] patches, double[][] tracks)
		{
			var noise = SnowNoise(seed ^ 0x7261u, u * 1.3, v * 1.3);
			var warp = (SnowNoise(seed ^ 0x51b3u, u * .8, v * .8) - .5) * .22 +
				(SnowNoise(seed ^ 0x34a7u, u * 2.1, v * 2.1) - .5) * .09 +
				(SnowNoise(seed ^ 0x1793u, u * 6, v * 6) - .5) * .025;
			var cover = 0.0;
			foreach (var p in patches)
			{
				var dx = (u - p[0]) / p[2]; var dy = (v - p[1]) / p[3];
				var edge = 1 - Math.Sqrt(dx * dx + dy * dy) + warp;
				var exposed = Math.Max(0, Math.Min(1, (noise - .3) / .32));
				var feather = Math.Max(0, Math.Min(1, edge / .6));
				cover = Math.Max(cover, feather * feather * (3 - 2 * feather) * (.64 + exposed * .28));
			}
			foreach (var p in tracks)
			{
				var dx = p[2] - p[0]; var dy = p[3] - p[1];
				var t = Math.Max(0, Math.Min(1, ((u - p[0]) * dx + (v - p[1]) * dy) / (dx * dx + dy * dy)));
				var x = u - p[0] - t * dx; var y = v - p[1] - t * dy;
				var width = p[4] * (.8 + noise * .4);
				var edge = Math.Max(0, Math.Min(1, (width - Math.Sqrt(x * x + y * y)) / .08));
				cover = Math.Max(cover, edge * (p[5] + (p[6] - p[5]) * t));
			}
			return cover;
		}
		List<(double Left, double Right)> UrbanStreetRuns(Street street)
		{
			var runs = new List<(double, double)>();
			foreach (var b in p.Blocks.Where(b => b.District != "village"))
			{
				var crossMin = street.Axis == "u" ? b.Top - 1 : b.Left - 1;
				var crossMax = street.Axis == "u" ? b.Bottom : b.Right;
				if (street.Fixed >= crossMin && street.Fixed <= crossMax)
					runs.Add(street.Axis == "u" ? (b.Left - 1.5, b.Right + .5) : (b.Top - 1.5, b.Bottom + .5));
			}
			if (street.Axis == "u" && Math.Abs(street.Fixed - p.River) <= 3) runs.Add((p.RiverReach[0] - .5, p.RiverReach[1] + .5));
			if (street.Axis == "v" && street.Fixed >= p.RiverReach[0] && street.Fixed <= p.RiverReach[1]) runs.Add((p.River - 3.5, p.River + 3.5));
			return runs;
		}
		static (double Core, double Rim) RoadEndProfile(List<(double Left, double Right)> runs, double along, double half)
		{
			var outside = double.PositiveInfinity;
			foreach (var run in runs) outside = Math.Min(outside, Math.Max(Math.Max(run.Left - along, 0), along - run.Right));
			if (outside >= 1) return (0, 0);
			var core = half * Math.Sqrt(Math.Max(0, 1 - outside * outside));
			return (core, core + (.62 - half) * Math.Max(0, 1 - outside / .5));
		}
		void Ground(HashSet<(int, int)> resources)
		{
			// Exterior loading-door routes remain passable snow, not a paved enclosure.
			bool IndustrialSnowEdge(int u, int v) =>
				!p.Blocks.Any(b => u >= b.Left && u < b.Right && v >= b.Top && v < b.Bottom) &&
				p.Blocks.Any(b => b.District == "industrial" && u >= b.Left - 1 && u <= b.Right && v >= b.Top - 1 && v <= b.Bottom);
			var snowAccess = p.Walkways.Where(a => !Road(p, a[0], a[1]) && IndustrialSnowEdge(a[0], a[1])).Select(a => (a[0], a[1])).ToHashSet();
			var pads = new Dictionary<(int, int), string>();
			foreach (var b in p.Blocks.Where(b => b.District != "village")) for (var u = b.Left; u < b.Right; u++) for (var v = b.Top; v < b.Bottom; v++)
						// Do not snow-mask blanket residential paving into detached islands.
						pads[(u, v)] = b.District == "industrial" ? "yard" : "snow";
			foreach (var z in p.SubBlocks.Where(z => z.Use == "civic"))
				for (var u = z.Left; u < z.Right; u++) for (var v = z.Top; v < z.Bottom; v++) pads[(u, v)] = "snow";
			foreach (var a in p.Gardens) for (var u = a[0]; u < a[2]; u++) for (var v = a[1]; v < a[3]; v++) pads[(u, v)] = "snow";
			foreach (var a in p.CivicAprons) for (var u = a[0]; u < a[2]; u++) for (var v = a[1]; v < a[3]; v++) pads[(u, v)] = "court";
			foreach (var o in p.Objects.Where(o => o.Entrance != null && o.District != "village"))
			{
				var margin = 0;
				for (var u = o.U - margin; u < o.U + o.Width + margin; u++) for (var v = o.V - margin; v < o.V + o.Height + margin; v++)
					if (!pads.TryGetValue((u, v), out var surface) || surface == "snow") pads[(u, v)] = o.District == "industrial" ? "yard" : "court";
				if (!snowAccess.Contains((o.Entrance[0], o.Entrance[1])))
					pads.TryAdd((o.Entrance[0], o.Entrance[1]), o.District == "village" ? "dirt" : "yard");
			}
			var formalPavingCells = new HashSet<(int, int)>();
			foreach (var a in p.CivicAprons)
				for (var u = a[0]; u < a[2]; u++) for (var v = a[1]; v < a[3]; v++) formalPavingCells.Add((u, v));
			var clearedSnowCells = p.Services.SelectMany(s => s.Driveway.Concat(s.RoadConnection)).Select(a => (a[0], a[1]))
				.Concat(p.Objects.Where(o => o.Asset.StartsWith("urban-service-", StringComparison.Ordinal)).Select(o => (o.U, o.V))).ToHashSet();
			var doorLinks = new Dictionary<(int, int), int>();
			foreach (var o in p.Objects.Where(o => o.Entrance != null))
			{
				var eu = o.Entrance[0]; var ev = o.Entrance[1];
				doorLinks.TryGetValue((eu, ev), out var mask);
				foreach (var (du, dv, bit) in new[] { (-1, 0, 1), (0, 1, 2), (1, 0, 4), (0, -1, 8) })
					if (eu + du >= o.U && eu + du < o.U + o.Width && ev + dv >= o.V && ev + dv < o.V + o.Height) mask |= bit;
				doorLinks[(eu, ev)] = mask;
			}
			var walks = p.Walkways.Select(a => (a[0], a[1])).Where(a => !snowAccess.Contains(a)).ToHashSet();
			var decals = GroundDecals();
			var streetRuns = p.Streets.ToDictionary(s => s, UrbanStreetRuns);
			var cache = new Dictionary<string, string>();
			for (var x0 = 0; x0 < width; x0 += 8) for (var y0 = 0; y0 < height; y0 += 8)
				{
					const int cw = 1088, ch = 288; var buffer = new byte[cw * ch * 4]; var any = false;
					for (var mx = x0; mx < Math.Min(width, x0 + 8); mx++) for (var my = y0; my < Math.Min(height, y0 + 8); my++)
						{
							var (u, v) = Logical(p, mx, my); if (resources.Contains((u, v))) continue;
							var wet = Water(p, u, v);
							var col = p.Streets.Where(s => s.Axis == "v" && v >= s.Start - 1 && v <= s.End + 1).OrderBy(s => Math.Abs(s.Fixed - u)).ThenByDescending(s => s.End - s.Start).FirstOrDefault();
							var row = p.Streets.Where(s => s.Axis == "u" && u >= s.Start - 1 && u <= s.End + 1).OrderBy(s => Math.Abs(s.Fixed - v)).ThenByDescending(s => s.End - s.Start).FirstOrDefault();
							var rural = !IsUrbanTerrain(p, u, v);
							var crossing = p.Crossings.OrderBy(c => Math.Abs(c - u)).First();
							pads.TryGetValue((u, v), out var pad);
							var formalPaving = formalPavingCells.Contains((u, v));
							var clearedSnow = clearedSnowCells.Contains((u, v));
							doorLinks.TryGetValue((u, v), out var doorMask);
							bool SnowNeighbor(int a, int b) => (!pads.TryGetValue((a, b), out var neighborPad) || neighborPad == "snow") &&
								!(a >= p.RiverReach[0] && a <= p.RiverReach[1] && Math.Abs(Math.Abs(b - p.River) - 2) < .5) &&
								!Road(p, a, b) && !Water(p, a, b);
							var snowWest = SnowNeighbor(u - 1, v); var snowEast = SnowNeighbor(u + 1, v);
							var snowNorth = SnowNeighbor(u, v - 1); var snowSouth = SnowNeighbor(u, v + 1);
							var bareNeighbors = new List<(int U, int V, string Pad)>();
							if (pad == null || pad == "snow") for (var a = u - 1; a <= u + 1; a++) for (var b = v - 1; b <= v + 1; b++)
								if (pads.TryGetValue((a, b), out var neighborPad) && neighborPad != "snow" && !(neighborPad == "court" && !formalPavingCells.Contains((a, b))) && !(neighborPad == "yard" && pad == null) && !Water(p, a, b)) bareNeighbors.Add((a, b, neighborPad));
							var safeRural = rural && !wet && !p.Starts.Any(a => Math.Abs(a[0] - u) <= 5 && Math.Abs(a[1] - v) <= 5);
							var farmPatches = safeRural ? p.RuralDirtPatches.Where(a => Math.Abs(a[0] - u) <= a[2] * 1.3 + .5 && Math.Abs(a[1] - v) <= a[3] * 1.3 + .5).ToArray() : Array.Empty<double[]>();
							var farmTracks = safeRural ? p.RuralTracks.Where(a => u >= Math.Min(a[0], a[2]) - 1 && u <= Math.Max(a[0], a[2]) + 1 && v >= Math.Min(a[1], a[3]) - 1 && v <= Math.Max(a[1], a[3]) + 1).ToArray() : Array.Empty<double[]>();
							var walking = walks.Contains((u, v));
							var westWalk = walking && (walks.Contains((u - 1, v)) || (doorMask & 1) != 0); var eastWalk = walking && (walks.Contains((u + 1, v)) || (doorMask & 4) != 0);
							var northWalk = walking && (walks.Contains((u, v - 1)) || (doorMask & 8) != 0); var southWalk = walking && (walks.Contains((u, v + 1)) || (doorMask & 2) != 0);
							var pathMask = (westWalk ? 1 : 0) | (southWalk ? 2 : 0) | (eastWalk ? 4 : 0) | (northWalk ? 8 : 0);
							var pathName = (pad == "yard" ? "alley-" : "footpath-") + pathMask.ToString("x2");
							var pathCut = kit.Samples[pathName];
							for (var y = 0; y < 64; y++) for (var x = 0; x < 128; x++)
								{
									if (Math.Abs((x + .5 - 64) / 64) + Math.Abs((y + .5 - 32) / 32) >= 1) continue;
									var du = (x + .5 - 64) / 128; var dv = (y + .5 - 32) / 64;
									var pu = u + (p.Reflected ? -du : du) + dv; var pv = v + (p.Reflected ? du : -du) + dv;
									var columnDistance = col != null && pv >= col.Start - .75 && pv <= col.End + .75 ? Math.Abs(pu - col.Fixed) : double.PositiveInfinity;
									var rowDistance = row != null && pu >= row.Start - .75 && pu <= row.End + .75 ? Math.Abs(pv - row.Fixed) : double.PositiveInfinity;
									var columnEnd = col != null ? Math.Max(0, Math.Max(col.Start - pv, pv - col.End)) : 0;
									var rowEnd = row != null ? Math.Max(0, Math.Max(row.Start - pu, pu - row.End)) : 0;
									var distance = Math.Min(columnEnd > 0 ? Math.Sqrt(columnDistance * columnDistance + columnEnd * columnEnd) : columnDistance,
										rowEnd > 0 ? Math.Sqrt(rowDistance * rowDistance + rowEnd * rowEnd) : rowDistance);
									var ruralWidth = rural ? RuralRoadHalfWidth(p.Seed, pu, pv) : .29;
									var urban = pu >= p.RiverReach[0] && pu <= p.RiverReach[1];
									var bank = Math.Abs(pv - p.River) < 8 ? Math.Abs(pv - RiverCenter(p, pu)) : double.PositiveInfinity;
									var bankWidth = bank < 4 ? .75 + SnowNoise(p.Seed ^ 0x1873u, pu * .65, pv * .65) * .3 : .75;
									var naturalBank = !urban && bank < 1.5 + bankWidth;
									var arterial = row?.Tier == "arterial" && rowDistance < .62 || col?.Tier == "arterial" && columnDistance < .62;
									var promenade = urban && Math.Abs(Math.Abs(pv - p.River) - 2) < .5;
									var pathX = p.Reflected ? 127 - x : x;
									var pathWidth = rural && walking ? .12 + SnowNoise(p.Seed ^ 0x179bu, pu * 1.6, pv * 1.6) * .035 : .09;
									var pathDistance = rural && walking ? FarmPathDistance(pu - u, pv - v, westWalk, eastWalk, northWalk, southWalk) : double.PositiveInfinity;
									var footpath = walking && (rural ? pathDistance < pathWidth :
										pathCut.Pixels[(y * 128 + pathX) * 4 + 3] != 0);
									var shoreDistance = Math.Abs(pv - p.River);
									var abutment = urban && Math.Abs(pu - crossing) < .5 && shoreDistance >= 1.25 && shoreDistance < 2.5;
									var visualWater = urban ? wet && !abutment : bank < 1.5;
									var material = visualWater ? "water" : naturalBank ? "dirt" : distance < (rural ? ruralWidth : arterial ? .42 : .29) ? (rural ? "dirt" : "asphalt") : promenade || !rural && distance < .62 ? "paving" : footpath ? (rural ? "dirt" : formalPaving ? "civic-paving" : pathName) : pad ?? "snow";
									if (material == "dirt" && !naturalBank && rural) material = (rowDistance <= columnDistance) != p.Reflected ? "dirt-fall" : "dirt-rise";
									if ((material == "paving" || material == "court") && promenade) material = "quay-paving";
									else if ((material == "paving" || material == "court") && pad == "court" && distance >= .62) material = "civic-paving";
									// Settled patches on unused hardscape; keep circulation/working aprons cleared.
									var snowEdge = naturalBank ? Math.Max(0, 1.9 - bank) : Math.Min(
										Math.Min(snowWest ? pu - u + .5 : double.PositiveInfinity, snowEast ? u + .5 - pu : double.PositiveInfinity),
										Math.Min(snowNorth ? pv - v + .5 : double.PositiveInfinity, snowSouth ? v + .5 - pv : double.PositiveInfinity));
									var snowStreetDistance = rural ? distance + .24 + .29 - ruralWidth : distance;
									var boundaryDistance = -snowEdge;
									if (rural && material == "snow" && !wet && !naturalBank && !footpath)
									{
										var nearest = double.PositiveInfinity;
										var donor = "snow";
										foreach (var neighbor in bareNeighbors)
										{
											var dx = Math.Max(0, Math.Abs(pu - neighbor.U) - .5); var dy = Math.Max(0, Math.Abs(pv - neighbor.V) - .5);
											var d = Math.Sqrt(dx * dx + dy * dy);
											if (d < nearest)
											{
												nearest = d;
												donor = neighbor.Pad == "court" ? "civic-paving" : neighbor.Pad == "paving" ? "paving" : neighbor.Pad == "yard" ? "yard" : (rowDistance <= columnDistance) != p.Reflected ? "dirt-fall" : "dirt-rise";
											}
										}
										var roadEdge = distance - (rural ? ruralWidth : .62);
										var nearUrbanRoad = roadEdge < .45 && rural && IsUrbanTerrain(p,
											rowDistance <= columnDistance ? pu : col?.Fixed ?? pu,
											rowDistance <= columnDistance ? row?.Fixed ?? pv : pv);
										if (roadEdge >= 0 && roadEdge < Math.Min(nearest, .45) && !nearUrbanRoad)
										{
											nearest = roadEdge;
											donor = rural ? ((rowDistance <= columnDistance) != p.Reflected ? "dirt-fall" : "dirt-rise") : "paving";
										}
										if (nearest < .45) { material = donor; boundaryDistance = nearest; }
									}
									var snowCover = material != "water" && material != "snow" && !abutment && !footpath && !clearedSnow && snowStreetDistance > .62 ?
										(naturalBank ? WinterPatchCover(p.Seed, pu, pv, snowStreetDistance, snowEdge) :
											Math.Max(formalPaving ? 0 : WinterPatchCover(p.Seed, pu, pv, snowStreetDistance, double.PositiveInfinity), (rural ? WinterBoundaryCover(p.Seed, pu, pv, boundaryDistance) : CityShoulderSnow(p.Seed, pu, pv, -boundaryDistance)))) : 0;
									if (rural && footpath && distance > ruralWidth)
									{
										var edge = pathDistance;
										snowCover = Math.Max(.08 + SnowNoise(p.Seed ^ 0x6851u, pu * 2.2, pv * 2.2) * .16, Math.Min(.95, Math.Max(0, (edge - pathWidth * .65) / (pathWidth * .35))));
									}
									if (safeRural && !naturalBank && distance > ruralWidth + .12 && (material == "snow" || footpath) && (farmPatches.Length > 0 || farmTracks.Length > 0))
									{
										var cover = RuralDirtCover(p.Seed, pu, pv, farmPatches, farmTracks);
										if (cover > 0)
										{
											snowCover = 1 - Math.Max(cover, footpath ? 1 - snowCover : 0);
											material = footpath ? ((rowDistance <= columnDistance) != p.Reflected ? "dirt-fall" : "dirt-rise") : "farm-earth";
										}
									}
									var roughRoad = rural && !naturalBank && !visualWater && distance < ruralWidth;
									var alongRoad = rowDistance <= columnDistance ? pu : pv;
									var acrossRoad = rowDistance <= columnDistance ? pv - (row?.Fixed ?? 0) : pu - (col?.Fixed ?? 0);
									if (roughRoad)
									{
										snowCover = Math.Max(snowCover, RuralRoadSnowCover(p.Seed, alongRoad, acrossRoad));
										if (Math.Abs(Math.Abs(acrossRoad) - .13) > .04) material = "farm-earth";
									}
									if (material == "farm-earth" && SnowNoise((p.Seed ^ 0x6321u) ^ 0x7253u, pu * .75, pv * .75) * .8 + SnowNoise((p.Seed ^ 0x6321u) ^ 0x3a15u, pu * 3, pv * 3) * .2 > .61)
										material = "farm-earth-alt";
									if (rural && !wet && !naturalBank && !visualWater && distance < .62)
									{
										var street = (rowEnd > 0 ? Math.Sqrt(rowDistance * rowDistance + rowEnd * rowEnd) : rowDistance) == distance ? row : col;
										var profile = RoadEndProfile(streetRuns[street], street.Axis == "u" ? pu : pv, arterial ? .42 : .29);
										if (distance < profile.Core) { material = "asphalt"; snowCover = 0; }
										else if (distance < profile.Rim) { material = "paving"; snowCover = CityShoulderSnow(p.Seed, pu, pv, profile.Rim - distance); }
									}
									var endDistance = Math.Min(pu - p.RiverReach[0], p.RiverReach[1] - pu);
									var endBank = urban && !abutment && (promenade || ((material == "paving" || material == "quay-paving") && bank < 3.5 && distance > .62)) &&
										endDistance < 2 && endDistance < .35 + SnowNoise(p.Seed ^ 0x2781u, pu * 2, pv * 2) * 1.25;
									if ((naturalBank && !visualWater) || endBank)
									{
										material = "farm-earth";
										snowCover = Math.Max(0, Math.Min(1, ((bank - 1.5) / bankWidth - .08 + SnowNoise(p.Seed ^ 0x3581u, pu * .9, pv * .9) * .35) / .48));
										if (SnowPixelVisible(p.Seed, pu, pv, snowCover))
										{
											if (!wet) continue;
											material = "snow";
										}
										snowCover = 0;
									}
									// Street shoulders follow the street, not repeated cell edges.
									var outerRoad = !rural && !promenade && !abutment && !clearedSnow && !footpath &&
										(pad == null || pad == "snow") && distance < .62 && material == "paving";
									if (outerRoad)
									{
										// Suppress snow at joins with another real hardscape surface.
										var street = (rowEnd > 0 ? Math.Sqrt(rowDistance * rowDistance + rowEnd * rowEnd) : rowDistance) == distance ? row : col;
										var other = street == row ? col : row;
										var cu = street.Axis == "u" ? Math.Max(street.Start, Math.Min(street.End, pu)) : street.Fixed;
										var cv = street.Axis == "v" ? Math.Max(street.Start, Math.Min(street.End, pv)) : street.Fixed;
										var qu = cu + (pu - cu) * .64 / distance; var qv = cv + (pv - cv) * .64 / distance;
										pads.TryGetValue(((int)Math.Floor(qu + .5), (int)Math.Floor(qv + .5)), out var adjacentPad);
										var joinsQuay = qu >= p.RiverReach[0] && qu <= p.RiverReach[1] && Math.Abs(Math.Abs(qv - p.River) - 2) < .5;
										var cross = other == null ? double.PositiveInfinity : (other.Axis == "u" ? qv : qu) - other.Fixed;
										var along = other?.Axis == "u" ? qu : qv;
										var end = other == null ? 0 : Math.Max(0, Math.Max(other.Start - along, along - other.End));
										var joinsStreet = Math.Sqrt(cross * cross + end * end) < .62;
										if ((adjacentPad == null || adjacentPad == "snow") && !joinsQuay && !joinsStreet)
											snowCover = Math.Max(snowCover, CityShoulderSnow(p.Seed, pu, pv, .62 - distance));
									}
									// Drift only over the landward quay rim, never its water-facing edge.
									if (promenade && !abutment && distance > .62) snowCover = CityShoulderSnow(p.Seed, pu, pv, 2.5 - Math.Abs(pv - p.River));
									// Use real terrain snow for both rims and accumulated interior patches.
									var cutSnow = !wet && !naturalBank && (rural || (!abutment && !clearedSnow && !footpath));
									if (cutSnow && snowCover > 0 && SnowPixelVisible(p.Seed, pu, pv, snowCover)) continue;
									if (material == "snow" && !wet) continue;
									if (material == "asphalt" && SnowNoise(p.Seed ^ 0x7253u, pu * .75, pv * .75) * .8 + SnowNoise(p.Seed ^ 0x3a15u, pu * 3, pv * 3) * .2 > .61)
										material = "asphalt-repair";
									var sample = kit.Samples[material == "court" ? "paving" : material]; var gx = (int)Math.Round((p.Reflected ? v - u : u - v) * 64.0 + x - 64); var gy = (int)Math.Round((u + v) * 32.0 + y - 32);
									var sx = ((gx % sample.Width) + sample.Width) % sample.Width; var sy = ((gy % sample.Height) + sample.Height) % sample.Height;
									if (material == "farm-earth" || material == "farm-earth-alt" || material == "dirt-fall" || material == "dirt-rise" || material == "civic-paving" || material == "quay-paving" || material == "yard")
									{
										var tileU = (int)Math.Floor((gx * sample.Height + gy * sample.Width) / (double)(sample.Width * sample.Height));
										var tileV = (int)Math.Floor((-gx * sample.Height + gy * sample.Width) / (double)(sample.Width * sample.Height));
										sx = gx - (tileU - tileV) * sample.Width / 2 + sample.Width / 2;
										sy = gy - (tileU + tileV) * sample.Height / 2;
									}
									// Whole native 6x6 water patches; pixel centers exclude the AA fringe.
									if (material == "water")
									{
										var tileU = (int)Math.Floor(((gx + .5) * sample.Height + (gy + .5) * sample.Width) / (sample.Width * sample.Height));
										var tileV = (int)Math.Floor((-(gx + .5) * sample.Height + (gy + .5) * sample.Width) / (sample.Width * sample.Height));
										sx = gx - (tileU - tileV) * sample.Width / 2 + sample.Width / 2;
										sy = gy - (tileU + tileV) * sample.Height / 2;
									}
									if (roughRoad && (material == "dirt-fall" || material == "dirt-rise") &&
										RuralRoadFlip(p.Seed, alongRoad, rowDistance <= columnDistance ? row.Fixed : col.Fixed))
									{
										sx = sample.Width - 1 - sx; sy = sample.Height - 1 - sy;
									}
									if (material == "paving" || material == "court")
										(sx, sy) = SidewalkSample(p.Seed, gx, gy, (rowDistance <= columnDistance) != p.Reflected);
									if (material == pathName) { sx = pathX; sy = y; }
									if ((material == "farm-earth" || material == "farm-earth-alt") && sample.Pixels[(sy * sample.Width + sx) * 4 + 3] != 255)
									{
										sample = kit.Samples["dirt"];
										sx = ((gx % sample.Width) + sample.Width) % sample.Width;
										sy = ((gy % sample.Height) + sample.Height) % sample.Height;
									}
									var src = (sy * sample.Width + sx) * 4; var dst = (((my - y0) * 32 + y) * cw + (mx - x0) * 128 + (my % 2) * 64 + x) * 4;
									Buffer.BlockCopy(sample.Pixels, src, buffer, dst, 4); any = true;
									// Close the source's partial-alpha rim without altering water RGB.
									if (material == "water") buffer[dst + 3] = 255;
									if (!cutSnow && snowCover > 0)
									{
										var snow = kit.Samples["snow"];
										var snowX = ((gx % snow.Width) + snow.Width) % snow.Width;
										var snowY = ((gy % snow.Height) + snow.Height) % snow.Height;
										var snowSrc = (snowY * snow.Width + snowX) * 4;
										for (var c = 0; c < 3; c++) buffer[dst + c] = (byte)Math.Floor(buffer[dst + c] * (1 - snowCover) + snow.Pixels[snowSrc + c] * snowCover + .5);
									}
								}
						}
					if (!any) continue;
					foreach (var decal in decals)
					{
						var dx = decal.X - (x0 * 128 - 64); var dy = decal.Y - (y0 * 32 - 32);
						if (dx >= cw || dy >= ch || dx + decal.Image.Width <= 0 || dy + decal.Image.Height <= 0) continue;
						for (var y = Math.Max(0, -dy); y < Math.Min(decal.Image.Height, ch - dy); y++)
							for (var x = Math.Max(0, -dx); x < Math.Min(decal.Image.Width, cw - dx); x++)
							{
								var from = (y * decal.Image.Width + x) * 4; var to = ((dy + y) * cw + dx + x) * 4;
								if (buffer[to + 3] == 0 || decal.Image.Data[from + 3] == 0) continue;
								var alpha = decal.Image.Data[from + 3] / 255.0;
								for (var channel = 0; channel < 3; channel++)
									buffer[to + channel] = (byte)Math.Floor(decal.Image.Data[from + channel] * alpha + buffer[to + channel] * (1 - alpha) + .5);
							}
					}
					var cx = Math.Min(width - 1, x0 + 4); var cy = Math.Min(height - 1, y0 + 4);
					var ox = x0 * 128 - 64 + cw / 2 - cx * 128 - (cy % 2) * 64; var oy = y0 * 32 - 32 + ch / 2 - cy * 32;
					using var sha256 = SHA256.Create();
					var key = BitConverter.ToString(sha256.ComputeHash(buffer)).Replace("-", "") + ":" + ox + ":" + oy;
					if (!cache.TryGetValue(key, out var id))
					{
						id = "urban.runtime.floor." + cache.Count; var image = "art/" + id + ".png";
						files[image] = new Png(buffer, SpriteFrameType.Rgba32, cw, ch).Save();
						// Keep even the lowest pixels of quay walls above all large ground chunks.
						Sprite(id, image, ox, oy, "\tImmobile:\n\t\tOccupiesSpace: false\n", -(width + height) * 2048); cache.Add(key, id);
					}
					var (au, av) = Logical(p, cx, cy); Actor(id, au, av);
				}
		}
	}
}
