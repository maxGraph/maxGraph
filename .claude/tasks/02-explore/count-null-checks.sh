#!/bin/bash
# usage: count.sh <dir>... ; counts per pattern, excluding node_modules/lib/dist
inc='--include=*.ts --include=*.tsx --include=*.js --include=*.mjs --include=*.cjs --include=*.md --include=*.mdx'
exc='--exclude-dir=node_modules --exclude-dir=lib --exclude-dir=dist --exclude-dir=build --exclude-dir=.docusaurus --exclude-dir=coverage --exclude-dir=stashed'
c() { grep -rEo $inc $exc "$1" "$2" 2>/dev/null | wc -l; }
printf "%-55s %6s %6s %7s %7s %7s %7s %6s\n" area '==null' '!=null' '===null' '!==null' '===und' '!==und' isNull
for d in "$@"; do
printf "%-55s %6s %6s %7s %7s %7s %7s %6s\n" "$d" \
 "$(c '[^=!]==[[:space:]]*null\b|\bnull[[:space:]]*==[^=]' "$d")" \
 "$(c '!=[[:space:]]*null\b|\bnull[[:space:]]*!=[^=]' "$d" | awk '{print $1}')" \
 "$(c '===[[:space:]]*null\b' "$d")" "$(c '!==[[:space:]]*null\b' "$d")" \
 "$(c '===[[:space:]]*undefined\b' "$d")" "$(c '!==[[:space:]]*undefined\b' "$d")" \
 "$(c 'isNullish\(' "$d")"
done
