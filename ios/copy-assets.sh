#!/bin/sh
# Only assets in the upstream manifest may enter the signed app.
set -eu
export LC_ALL=C
source_dir="${SRCROOT:?}/../app"
manifest="$SRCROOT/../assets.txt"
output="${TARGET_BUILD_DIR:?}/${UNLOCALIZED_RESOURCES_FOLDER_PATH:?}/Cottage"

for directory in "$source_dir" "$source_dir/assets" "$source_dir/assets/visitors" "$source_dir/vendor"; do
    if [ ! -d "$directory" ] || [ -L "$directory" ]; then
        echo "error: Unexpected asset directory: $directory" >&2
        exit 1
    fi
done

# Xcode's script sandbox allows writing the declared output, not its children.
# Assemble the whole directory in the target's scratch space before replacing it.
scratch=$(mktemp -d "${TEMP_DIR:?}/Cottage.XXXXXX")
trap 'rm -rf "$scratch"' EXIT
destination="$scratch/Cottage"
mkdir -p "$destination/assets/visitors" "$destination/vendor"
while IFS= read -r name || [ -n "$name" ]; do
    if ! printf '%s\n' "$name" | grep -Eq '^((assets|assets/visitors|vendor)/)?[A-Za-z0-9][A-Za-z0-9_.-]*\.(html|js|css|svg|png|txt)$' ||
       [ ! -f "$source_dir/$name" ] || [ -L "$source_dir/$name" ] || [ -e "$destination/$name" ]; then
        echo "error: Invalid, missing or duplicate asset: $name" >&2
        exit 1
    fi
    cp "$source_dir/$name" "$destination/$name"
done < "$manifest"
for required in index.html app.js local-data.js backup.js; do
    if [ ! -s "$destination/$required" ]; then
        echo "error: Missing required asset: $required" >&2
        exit 1
    fi
done

if [ -e "$output" ]; then
    mv "$output" "$scratch/previous"
fi
mv "$destination" "$output"
