# compares two folders of parity screenshots, paired by file name
# usage: python3 docs/compare-parity-finals-lab2.py <bladeDir> <reactDir>
# a pixel differs when any channel is off by more than 8. a pair passes with 0 differing pixels.
# exits 1 when any pair fails or a file has no partner.
import sys
from pathlib import Path

from PIL import Image, ImageChops

TOLERANCE = 8


def differing_pixels(a, b):
    # per channel difference, then keep pixels where the biggest channel gap is over the tolerance
    diff = ImageChops.difference(a.convert('RGB'), b.convert('RGB'))
    red, green, blue = diff.split()
    worst = ImageChops.lighter(ImageChops.lighter(red, green), blue)
    over = worst.point(lambda v: 255 if v > TOLERANCE else 0)
    return over.histogram()[255]


def main():
    if len(sys.argv) != 3:
        print('usage: python3 docs/compare-parity-finals-lab2.py <bladeDir> <reactDir>')
        return 2

    left_dir, right_dir = Path(sys.argv[1]), Path(sys.argv[2])
    # a typo in either folder name must not pass as 0/0
    if not left_dir.is_dir() or not right_dir.is_dir():
        print('FAIL: both folders must exist')
        return 1
    left = {p.name for p in left_dir.glob('*.png')}
    right = {p.name for p in right_dir.glob('*.png')}
    failed = 0

    for name in sorted(left | right):
        if name not in right or name not in left:
            where = right_dir if name not in right else left_dir
            print(f'FAIL {name}: missing in {where}')
            failed += 1
            continue

        a = Image.open(left_dir / name)
        b = Image.open(right_dir / name)
        if a.size != b.size:
            print(f'FAIL {name}: size {a.size[0]}x{a.size[1]} vs {b.size[0]}x{b.size[1]}')
            failed += 1
            continue

        count = differing_pixels(a, b)
        if count:
            print(f'FAIL {name}: {count} differing pixels')
            failed += 1
        else:
            print(f'PASS {name}')

    total = len(left | right)
    if total == 0:
        print('FAIL: no screenshots found')
        return 1
    print(f'{total - failed}/{total} pairs pass')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
