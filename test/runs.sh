cd "$(dirname "$0")/.."; for s in good normal lazy awful; do for i in 1 2 3; do node test/bot.js $i $s & done; wait; done
