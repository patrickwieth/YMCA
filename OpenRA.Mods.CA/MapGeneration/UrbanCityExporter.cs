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
		void Sprite(string id, string filename, double x, double y, string body, int z = 0, string palette = "terrain")
		{
			rules.Append($"{id.ToUpperInvariant()}:\n\tAlwaysVisible:\n{body}\tRenderSprites:\n\t\tImage: {id}\n\t\tPalette: {palette}\n\tWithSpriteBody:\n\tBodyOrientation:\n\t\tQuantizedFacings: 1\n");
			sequences.Append($"{id}:\n\tidle:\n\t\tFilename: {filename}\n\t\tLength: 1\n\t\tOffset: {F(x)},{F(y)}\n\t\tZOffset: {z}\n");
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
					var mirrored = o.Mirrored ^ (p.Reflected && (o.Entrance != null || cut.Category.StartsWith("courtyard", StringComparison.Ordinal) || cut.Category == "river-prop"));
					var objectWidth = p.Reflected ? o.Height : o.Width;
					var objectHeight = p.Reflected ? o.Width : o.Height;
					var image = "art/" + o.Asset + (mirrored ? ".mirror" : "") + ".png";
					files[image] = kit.Files[image];
					var pumpjack = o.Asset == "soviet-oil-pumpjack" || o.Asset == "soviet-oil-pumpjack-yard";
					var refinery = o.Asset == "soviet-compact-refinery" || o.Asset == "soviet-refinery-powerhouse";
					var kind = o.Asset == "soviet-district-bank" ? "Bank" : pumpjack ? "Oelfoerderanlage" : refinery ? "Raffinerie" : o.CivicRole == "fire" ? "Feuerwehrdepot" : o.CivicRole == "police" ? "Polizeistation" :
						o.District == "industrial" ? "Industriegebaeude" : o.District == "village" ? "Dorfgebaeude" : "Stadtgebaeude";
					var income = o.Asset == "soviet-district-bank" ? 25 : pumpjack ? 20 : refinery ? 30 : 0;
					var body = "\tImmobile:\n\t\tOccupiesSpace: " + (cut.Category == "parked-vehicle" ? "true" : "false") + "\n";
					if (cut.Category.StartsWith("courtyard", StringComparison.Ordinal))
						body = $"\tBuilding:\n\t\tDimensions: {objectWidth},{objectHeight}\n\t\tFootprint: {string.Join(" ", Enumerable.Repeat(new string('x', objectWidth), objectHeight))}\n";
					if (o.Entrance != null)
					{
						body = $"\tBuilding:\n\t\tDimensions: {objectWidth},{objectHeight}\n\t\tFootprint: {string.Join(" ", Enumerable.Repeat(new string('x', objectWidth), objectHeight))}\n\tHealth:\n\t\tHP: 100000\n\tHitShape:\n\tTooltip:\n\t\tName: {o.Asset.Replace('-', ' ')}\n\tSelectable:\n\tSelectionDecorations:\n\tTargetable:\n\t\tTargetTypes: Ground, Structure\n\tUrbanBuildingDetails:\n\t\tKind: {kind}\n";
						if (income == 0 && string.IsNullOrEmpty(o.CivicRole) && o.District != "industrial") body += "\t\tNeighborhoodContributor: true\n";
						if (income == 0 && string.IsNullOrEmpty(o.CivicRole)) body += "\tInherits@URBAN-GARRISON: ^URBAN-CIVILIAN-GARRISON\n";
						if (income != 0) body += $"\tMustBeDestroyed:\n\tUrbanIncomeBuilding:\n\t\tCapacity: 6\n\t\tIncome: {income}\n{(income == 25 ? kit.Text("bank-neighborhood.yaml") : "")}\t\tIncomeMilliseconds: 5000\n\t\tCombatMilliseconds: 4000\n\tWithIdleOverlay@URBAN-FLAG:\n\t\tImage: ctflag\n\t\tSequence: idle\n\t\tPalette: player\n\t\tIsPlayerPalette: true\n\t\tOffset: 0,724,0\n\t\tRequiresCondition: urban-occupied\n";
					}
					if (o.Entrance != null && (income != 0 || string.IsNullOrEmpty(o.CivicRole)))
					{
						var flagOffset = "0,0," + (int)Math.Floor(Math.Max(0, cut.Ground_in_cutout[1] - 8) * 1448.0 / 64 + .5);
						if (income != 0) body = body.Replace("Offset: 0,724,0", "Offset: " + flagOffset, StringComparison.Ordinal);
						else body += "\tWithIdleOverlay@URBAN-FLAG:\n\t\tOffset: " + flagOffset + "\n";
					}
					Sprite(id, image, cut.Size[0] / 2.0 - (mirrored ? cut.Size[0] - cut.Ground_in_cutout[0] : cut.Ground_in_cutout[0]), cut.Size[1] / 2.0 - cut.Ground_in_cutout[1], body);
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
					if (u % 3 == 0) Add("bridge-asphalt-crack-a", u + .18, v + .16);
				}
			foreach (var u in p.Crossings) for (double v = 12; v < p.Size - 12; v += .5)
				{
					if (Math.Abs(v - p.River) < 2 || !Road(p, u, v) || !IsUrbanTerrain(p, u, v)) continue;
					if (!p.Rows.Any(r => Math.Abs(v - r) < .7)) Add("street-yellow-dash-rise", u, v);
					if (v % 3 == 0) Add("bridge-asphalt-crack-b", u + .18, v + .16);
				}
			return result;
		}
		// Must match UrbanGroundGeometry.ts. Masks reveal the native winter terrain;
		// no source building/landscape pixels are recolored.
		static double SnowHash(uint seed, int x, int y) =>
			unchecked(((uint)(x * 73856093) ^ (uint)(y * 19349663) ^ seed) % 1024) / 1023.0;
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
		static bool WinterSnowAt(uint seed, double u, double v, double threshold) =>
			threshold < 1 && SnowNoise(seed, u * 1.3, v * 1.3) * .8 + SnowNoise(seed ^ 0x51a7u, u * 7, v * 7) * .2 > threshold;
		void Ground(HashSet<(int, int)> resources)
		{
			var pads = new Dictionary<(int, int), string>();
			foreach (var b in p.Blocks.Where(b => b.District != "village")) for (var u = b.Left; u < b.Right; u++) for (var v = b.Top; v < b.Bottom; v++)
						pads[(u, v)] = b.District == "industrial" ? "yard" : "court";
			foreach (var a in p.CivicAprons) for (var u = a[0]; u < a[2]; u++) for (var v = a[1]; v < a[3]; v++) pads[(u, v)] = "court";
			foreach (var a in p.Gardens) for (var u = a[0]; u < a[2]; u++) for (var v = a[1]; v < a[3]; v++) pads[(u, v)] = "court";
			foreach (var o in p.Objects.Where(o => o.Entrance != null))
			{
				var margin = o.District == "industrial" ? 1 : 0;
				for (var u = o.U - margin; u < o.U + o.Width + margin; u++) for (var v = o.V - margin; v < o.V + o.Height + margin; v++) pads.TryAdd((u, v), o.District == "village" ? "dirt" : "yard");
				pads.TryAdd((o.Entrance[0], o.Entrance[1]), o.District == "village" ? "dirt" : "yard");
			}
			var formalPavingCells = new HashSet<(int, int)>();
			foreach (var a in p.CivicAprons.Concat(p.Gardens))
				for (var u = a[0]; u < a[2]; u++) for (var v = a[1]; v < a[3]; v++) formalPavingCells.Add((u, v));
			var walks = p.Walkways.Select(a => (a[0], a[1])).ToHashSet();
			var decals = GroundDecals();
			var cache = new Dictionary<string, string>();
			for (var x0 = 0; x0 < width; x0 += 8) for (var y0 = 0; y0 < height; y0 += 8)
				{
					const int cw = 1088, ch = 288; var buffer = new byte[cw * ch * 4]; var any = false;
					for (var mx = x0; mx < Math.Min(width, x0 + 8); mx++) for (var my = y0; my < Math.Min(height, y0 + 8); my++)
						{
							var (u, v) = Logical(p, mx, my); if (resources.Contains((u, v))) continue;
							var wet = Water(p, u, v);
							var col = p.Streets.Where(s => s.Axis == "v" && v >= s.Start && v <= s.End).OrderBy(s => Math.Abs(s.Fixed - u)).FirstOrDefault();
							var row = p.Streets.Where(s => s.Axis == "u" && u >= s.Start && u <= s.End).OrderBy(s => Math.Abs(s.Fixed - v)).FirstOrDefault();
							var rural = !IsUrbanTerrain(p, u, v);
							var crossing = p.Crossings.OrderBy(c => Math.Abs(c - u)).First();
							pads.TryGetValue((u, v), out var pad);
							var formalPaving = formalPavingCells.Contains((u, v));
							var walking = walks.Contains((u, v));
							var westWalk = walking && walks.Contains((u - 1, v)); var eastWalk = walking && walks.Contains((u + 1, v));
							var northWalk = walking && walks.Contains((u, v - 1)); var southWalk = walking && walks.Contains((u, v + 1));
							for (var y = 0; y < 64; y++) for (var x = 0; x < 128; x++)
								{
									if (Math.Abs((x + .5 - 64) / 64) + Math.Abs((y + .5 - 32) / 32) >= 1) continue;
									var du = (x + .5 - 64) / 128; var dv = (y + .5 - 32) / 64;
									var pu = u + (p.Reflected ? -du : du) + dv; var pv = v + (p.Reflected ? du : -du) + dv;
									var columnDistance = col != null && pv >= col.Start - .5 && pv <= col.End + .5 ? Math.Abs(pu - col.Fixed) : double.PositiveInfinity;
									var rowDistance = row != null && pu >= row.Start - .5 && pu <= row.End + .5 ? Math.Abs(pv - row.Fixed) : double.PositiveInfinity;
									var distance = Math.Min(columnDistance, rowDistance);
									var urban = pu >= p.RiverReach[0] && pu <= p.RiverReach[1];
									var bank = !urban && Math.Abs(pv - p.River) < 8 ? Math.Abs(pv - RiverCenter(p, pu)) : double.PositiveInfinity;
									var arterial = row?.Tier == "arterial" && rowDistance < .62 || col?.Tier == "arterial" && columnDistance < .62;
									var promenade = urban && Math.Abs(Math.Abs(pv - p.River) - 2) < .5;
									var footpath = walking && (rural ?
										(Math.Abs(pv - v) < .09 && (pu < u ? westWalk : eastWalk) || Math.Abs(pu - u) < .09 && (pv < v ? northWalk : southWalk)) :
										((Math.Abs(pv - v) < .26 || (pv < v ? northWalk : southWalk)) &&
										(Math.Abs(pu - u) < .26 || (pu < u ? westWalk : eastWalk))));
									var shoreDistance = Math.Abs(pv - p.River);
									var abutment = urban && Math.Abs(pu - crossing) < .5 && shoreDistance >= 1.25 && shoreDistance < 2.5;
									var visualWater = urban ? wet && !abutment : bank < 1.5;
									var material = visualWater ? "water" : bank < 1.9 ? "dirt" : distance < (arterial ? .42 : .29) ? (rural ? "dirt" : "asphalt") : promenade || !rural && distance < .62 ? "paving" : footpath ? (rural ? "dirt" : "asphalt") : pad ?? "snow";
									if (material == "dirt" && bank >= 1.9 && rural) material = (rowDistance <= columnDistance) != p.Reflected ? "dirt-fall" : "dirt-rise";
									if ((material == "paving" || material == "court") && promenade) material = "quay-paving";
									else if ((material == "paving" || material == "court") && formalPaving && distance >= .62) material = "civic-paving";
									var snowThreshold = !visualWater && !abutment && !footpath && distance >= (arterial ? .42 : .29) ?
										!rural ? promenade ? (shoreDistance < 1.76 || shoreDistance > 2.3 ? .38 : 1) :
										distance < .62 ? .48 : pad != null ? .60 : 1 : bank < 1.9 ? .46 : 1 : 1;
									if (material != "water" && WinterSnowAt(p.Seed, pu, pv, snowThreshold)) material = "snow";
									if (material == "snow" && !wet) continue;
									var sample = kit.Samples[material == "court" ? "paving" : material]; var gx = (int)Math.Round((p.Reflected ? v - u : u - v) * 64.0 + x - 64); var gy = (int)Math.Round((u + v) * 32.0 + y - 32);
									var sx = ((gx % sample.Width) + sample.Width) % sample.Width; var sy = ((gy % sample.Height) + sample.Height) % sample.Height;
									if (material == "dirt-fall" || material == "dirt-rise" || material == "civic-paving" || material == "quay-paving")
									{
										var tileU = (int)Math.Floor((gx * sample.Height + gy * sample.Width) / (double)(sample.Width * sample.Height));
										var tileV = (int)Math.Floor((-gx * sample.Height + gy * sample.Width) / (double)(sample.Width * sample.Height));
										sx = gx - (tileU - tileV) * sample.Width / 2 + sample.Width / 2;
										sy = gy - (tileU + tileV) * sample.Height / 2;
									}
									if (material == "paving" || material == "court")
									{
										var sampleU = p.Reflected ? pv : pu; var sampleV = p.Reflected ? pu : pv;
										sx = gx - (int)Math.Floor(sampleU) * 64 + (int)Math.Floor(sampleV * 2) * 32 + 97;
										sy = gy - (int)Math.Floor(sampleU) * 32 - (int)Math.Floor(sampleV * 2) * 16 + 39;
									}
									var src = (sy * sample.Width + sx) * 4; var dst = (((my - y0) * 32 + y) * cw + (mx - x0) * 128 + (my % 2) * 64 + x) * 4;
									Buffer.BlockCopy(sample.Pixels, src, buffer, dst, 4); any = true;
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
					var key = Convert.ToHexString(SHA256.HashData(buffer)) + ":" + ox + ":" + oy;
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
