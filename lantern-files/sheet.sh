#!/bin/bash
# sheet.sh dir out.jpg cols width  -> contact sheet
ffmpeg -loglevel error -y -pattern_type glob -i "$1/*.jpg" -vf "scale=${4:-270}:-1,tile=${3:-8}x$(( ($(ls $1/*.jpg | wc -l) + ${3:-8} - 1) / ${3:-8} )):padding=6" -frames:v 1 -q:v 3 "$2"
