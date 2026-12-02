"""Read-only inventory of supplied PNGs, catalog references and actual generated use."""
import hashlib
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SUPPLIED = Path('E:/SharedShitzens/src/openRA/retrodiffusion/city und village')
ART = ROOT / 'art-source/urban-warfare'


def audit():
    catalog = json.loads((ART / 'cutout-catalog.json').read_text())
    used = set()
    maps = []
    for path in sorted((ROOT / 'mods/ca/maps').glob('urban-generated-*.oramap')):
        with zipfile.ZipFile(path) as archive:
            if 'urban-plan.json' not in archive.namelist():
                continue
            plan = json.loads(archive.read('urban-plan.json'))
            used.update(o['asset'] for o in plan['objects'])
            maps.append(path.name)
    files = []
    for source in sorted(SUPPLIED.glob('*.png')):
        references = [r for r in catalog if r.get('source') == source.name or source.name in r.get('sources', {})]
        runtime = ROOT / 'mods/ca/bits/misc/buildings' / source.name
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        files.append(dict(source=source.name, sha256=digest,
            original_imported=runtime.exists(),
            imported_identical=runtime.exists() and hashlib.sha256(runtime.read_bytes()).hexdigest()==digest,
            catalog=[dict(id=r['id'], category=r['category'], observed_in_generated_maps=r['id'] in used,
                exclusion=r.get('runtimeExclusionReason')) for r in references]))
    return dict(scope='city und village PNGs only; catalog reference is NOT proof of runtime use; observed maps are a finite sample',
        maps=maps, files=files)


if __name__ == '__main__':
    report=audit()
    output=ART/'commerce-art/supplied-audit.json'
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(report,indent=2)+'\n', encoding='utf-8', newline='\n')
    print(len(report['files']), 'source PNGs;', len(report['maps']), 'generated packages inspected')
    print('Without catalog references:')
    for record in report['files']:
        if not record['catalog']:
            print(record['source'])
