"""Reproduce the visual review queue without accepting any training samples."""
from collections import Counter
from dataset import ROOT, WORK, checksum, read, write


def screen(folder, decisions, expected):
    queue = []
    seen = set()
    for name, digest in [('manifest', 'manifest_sha256'), ('patches', 'patch_sha256')]:
        path = folder / (name + '.json')
        if checksum(path) != expected[digest]:
            raise ValueError(f'Unexpected input: {name}')
        for row in read(path):
            key = row['sha256']
            if key in seen or decisions.get(key) not in {'inspect', 'hold', 'exclude_cooked'}:
                raise ValueError(key)
            seen.add(key)
            if decisions[key] == 'inspect':
                queue.append(dict(row, origin=name, status='review'))
    if seen != set(decisions):
        raise ValueError('Stale review decisions')
    return queue


if __name__ == '__main__':
    folder = WORK / 'v6-review'
    queue = screen(folder, read(ROOT / 'v6-screen.json'), read(ROOT / 'v6-review-report.json'))
    write(folder / 'inspect.json', queue)
    print(Counter(label for row in queue for label in row['targets']))
