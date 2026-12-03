"""Copy versioned mod data from the working tree, never local caches/archives.

Requires a Git checkout. Deliberately fails closed for source archives without an
index. Does not publish anything, modify source files, or delete an old destination.
"""
import argparse
from pathlib import Path
import shutil
import subprocess


def mod_files(root):
    root = Path(root).resolve()
    top = Path(subprocess.check_output(['git', '-C', str(root), 'rev-parse', '--show-toplevel'], text=True).strip()).resolve()
    if top != root:
        raise ValueError('Source must be the repository root')
    names = subprocess.check_output(['git', '-C', str(root), 'ls-files', '-z', '--', 'mods/']).decode('utf-8').split('\0')
    files = [Path(name) for name in names if name]
    if not files:
        raise ValueError('No versioned mod data found')
    for path in files:
        if path.is_absolute() or '..' in path.parts or len(path.parts) < 3 or path.parts[0] != 'mods':
            raise ValueError(f'Invalid mod path: {path}')
        if not (root / path).is_file():
            raise ValueError(f'Missing versioned mod file: {path}')
    return files


def copy_mod_data(root, destination):
    root, destination = Path(root).resolve(), Path(destination).resolve()
    source = root / 'mods'
    if destination == source or source in destination.parents or destination in source.parents:
        raise ValueError('Destination must not overlap source mod data')
    files = mod_files(root)
    # Engine common data may already exist, but never mix our mods with stale output.
    for mod in {p.parts[1] for p in files}:
        if (destination / mod).exists():
            raise ValueError(f'Destination mod already exists; use a clean staging directory: {mod}')
    for path in files:
        target = destination / path.relative_to('mods')
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(root / path, target)
    return len(files)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path, nargs='?')
    parser.add_argument('--check-only', action='store_true')
    args = parser.parse_args()
    if args.check_only:
        files = mod_files(args.source)
        print(f'{len(files)} versioned mod files; {sum((args.source / p).stat().st_size for p in files)} bytes')
    else:
        if args.destination is None:
            parser.error('destination required unless --check-only is used')
        print(f'Copied {copy_mod_data(args.source, args.destination)} versioned mod files')
