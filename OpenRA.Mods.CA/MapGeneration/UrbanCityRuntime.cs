using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using Jint;
using Newtonsoft.Json;

namespace OpenRA.Mods.CA.MapGeneration
{
	// Shared TypeScript planner, embedded at build time. No external executable,
	// user scripts, CLR interop or file/network APIs are exposed to the interpreter.
	static class UrbanCityRuntime
	{
		// DTO fields are populated from the embedded catalog / interpreter JSON.
#pragma warning disable CS0649
		internal sealed class Asset
		{
			public string Id, Category, CivicRole, Frontage;
			public int[] Size, Ground_in_cutout;
		}
		internal sealed class Item
		{
			public string Asset, District, CivicRole;
			public int U, V, Width, Height;
			public bool Mirrored, WaterDecoration;
			public int[] Entrance, Access;
		}
		internal sealed class Block { public int Left, Right, Top, Bottom; public string District; }
		internal sealed class Street { public string Axis, Tier; public int Fixed, Start, End; }
		internal sealed class SubBlock { public int Left, Right, Top, Bottom; public string Use; }
		internal sealed class Tree { public int U, V, Variant; }
		internal sealed class Service { public string Role; public int ObjectIndex; public int[][] Driveway, RoadConnection; }
		internal sealed class Layout
		{
			public int Size, Players, River;
			public bool Reflected;
			public uint Seed;
			public int[] Columns, Rows, Crossings, RiverReach;
			public int[][] Starts, Resources, Walkways, CivicAprons, Gardens;
			public double[][] RuralDirtPatches = Array.Empty<double[]>(), RuralTracks = Array.Empty<double[]>();
			public Street[] Streets;
			public Tree[] Trees;
			public Item[] Objects;
			public Block[] Blocks;
			public SubBlock[] SubBlocks = Array.Empty<SubBlock>();
			public Service[] Services;
			public string[] MissingServiceArt;
			[JsonIgnore] public string SourceJson;
		}
		internal sealed class Sample { public int Width, Height; public byte[] Pixels; }
#pragma warning restore CS0649
		internal sealed class Kit
		{
			public readonly Dictionary<string, byte[]> Files;
			public readonly Asset[] Assets;
			public readonly Dictionary<string, string> BuildingNames;
			public readonly Dictionary<string, Sample> Samples;
			public readonly string Fingerprint;
			public Kit()
			{
				using var stream = typeof(UrbanCityRuntime).Assembly.GetManifestResourceStream("OpenRA.Mods.CA.MapGeneration.UrbanRuntime.kit.zip")
					?? throw new InvalidDataException("Missing embedded Urban runtime kit. Run prepare-urban-runtime before building.");
				using var bytes = new MemoryStream(); stream.CopyTo(bytes);
				using var sha256 = SHA256.Create();
				Fingerprint = BitConverter.ToString(sha256.ComputeHash(bytes.ToArray())).Replace("-", "").ToLowerInvariant();
				bytes.Position = 0;
				using var archive = new ZipArchive(bytes, ZipArchiveMode.Read);
				Files = new Dictionary<string, byte[]>(StringComparer.Ordinal);
				foreach (var entry in archive.Entries)
				{
					using var input = entry.Open(); using var output = new MemoryStream(); input.CopyTo(output);
					Files.Add(entry.FullName, output.ToArray());
				}
				Assets = JsonConvert.DeserializeObject<Asset[]>(Text("catalog.json"));
				BuildingNames = JsonConvert.DeserializeObject<Dictionary<string, string>>(Text("building-names.json"));
				Samples = JsonConvert.DeserializeObject<Dictionary<string, Sample>>(Text("samples.json"));
				foreach (var pair in Samples) pair.Value.Pixels = Files["samples/" + pair.Key + ".rgba"];
			}
			public string Text(string name) => Encoding.UTF8.GetString(Files[name]);
		}
		static readonly Lazy<Kit> SharedKit = new(() => new Kit());
		internal static Kit Assets => SharedKit.Value;
		public static int LogicalSize(int players) => MapGenerationOptions.UrbanLogicalSize(players);
		public static MapPlan Generate(MapGenerationOptions options)
		{
			var kit = Assets;
			// Bounded cumulative script allocation (not retained layout size). The
			// expanded building/landscape kit exceeds the old small-kit 128 MiB
			// allowance on large cities even after reducing temporary site objects.
			using var engine = new Engine(c => c.LimitMemory(256 * 1024 * 1024).LimitRecursion(128)
				.MaxStatements(50000000).TimeoutInterval(TimeSpan.FromSeconds(30)));
			engine.SetValue("urbanSeed", (double)unchecked((uint)options.Seed));
			engine.SetValue("urbanPlayers", options.Players);
			engine.SetValue("urbanCatalog", kit.Text("catalog.json"));
			engine.Execute("var exports = {};\n" + kit.Text("planner.js"));
			var json = engine.Evaluate("var city = exports.generateCity(urbanSeed, urbanPlayers, JSON.parse(urbanCatalog)); exports.validateCity(city); JSON.stringify(city);").AsString();
			var layout = JsonConvert.DeserializeObject<Layout>(json);
			layout.SourceJson = json;
			if (layout.Players != options.Players || layout.Size != LogicalSize(options.Players) || layout.MissingServiceArt.Length != 0)
				throw new InvalidDataException("Urban planner returned incomplete civic or player data.");
			var plan = new MapPlan(layout.Size + 8, layout.Size * 2 + 16) { Seed = options.Seed, UrbanCity = layout };
			for (var x = 0; x < plan.Width; x++) for (var y = 0; y < plan.Height; y++)
				{
					var (u, v) = Logical(layout, x, y);
					plan.SetTerrain(x, y, Water(layout, u, v) ? PlannedTerrain.Water : PlannedTerrain.Land);
				}
			foreach (var point in layout.Starts)
			{
				var x = (layout.Reflected ? point[1] : point[0]) + layout.Size / 2 + 8;
				var y = (layout.Reflected ? point[0] : point[1]) - layout.Size / 2;
				plan.Spawns.Add(new PlanPoint((int)Math.Floor((x - y) / 2.0), x + y));
			}
			return plan;
		}
		internal static (int U, int V) Logical(Layout p, int x, int y)
		{
			var u = (y + 1) / 2 + x - (p.Size / 2 + 8);
			var v = y / 2 - x + p.Size / 2;
			return p.Reflected ? (v, u) : (u, v);
		}
		internal static double RiverCenter(Layout p, double u)
		{
			var d = u < p.RiverReach[0] ? p.RiverReach[0] - u : u > p.RiverReach[1] ? u - p.RiverReach[1] : 0;
			var t = Math.Min(d / 10, 1);
			var phase = ((p.Seed >> (u < p.RiverReach[0] ? 0 : 8)) & 255) / 255.0 * Math.PI * 2;
			return p.River + 5 * t * t * (3 - 2 * t) * Math.Sin(d / 7 + phase);
		}
		internal static bool IsUrbanTerrain(Layout p, double u, double v) =>
			(u >= p.RiverReach[0] && u <= p.RiverReach[1] && Math.Abs(v - p.River) <= 3) ||
			p.Blocks.Any(b => b.District != "village" && u >= b.Left - 1 && u <= b.Right && v >= b.Top - 1 && v <= b.Bottom);
		internal static bool Water(Layout p, double u, double v) => Math.Abs(v - RiverCenter(p, u)) < 1.5;
		internal static bool Road(Layout p, double u, double v) => Water(p, u, v) ? p.Crossings.Any(c => c == u) :
			p.Streets.Any(s => s.Axis == "u" ? v == s.Fixed && u >= s.Start && u <= s.End : u == s.Fixed && v >= s.Start && v <= s.End);
	}
}
