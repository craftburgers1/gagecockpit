#!/bin/sh
# 구운 원본 GLB를 압축해 models/에 넣는다. 사용법: pack.sh <bl폴더> <gltfpack경로>
B=$1; G=$2; O=$(dirname "$0")/../../models
p() { i=$1; o=$2; shift 2; [ -f "$i" ] && "$G" -i "$i" -o "$O/$o.glb" -cc -kn -km -ke -kv -vtf "$@"; }
for m in restaurant salon home; do p "$B/final/room-$m.raw.glb" "room-$m"; cp "$B/final/room-$m.jpg" "$B/final/room-$m-env.jpg" "$O/" 2>/dev/null; done
for n in pos printer laptop safe top fridge shelf supply desk; do p "$B/things/$n.raw.glb" "r-$n"; done
p "$B/things/tree.raw.glb" r-tree -si 0.8; p "$B/things/cat.raw.glb" r-cat -si 0.7
for n in staff clerk owner guest1 guest2 guest3; do p "$B/people/$n.raw.glb" "r-$n" -si 0.35; done
# 재질 그림은 webp로: 색 768px, 결(노멀) 512px
python3 -c "
import sys, glob, os; from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.jpg'):
    n = os.path.basename(f)[:-4]; m = 512 if n.endswith('_n') else 768; i = Image.open(f); i.thumbnail((m, m), Image.LANCZOS); i.save(sys.argv[2] + '/' + n + '.webp', quality=82, method=6)
" "$B/tex" "$O/tex"
cp "$B/garden.jpg" "$O/garden.jpg"
