#!/usr/bin/sh

export CONTAINER_IP=$(hostname -I | awk '{print $1}')

cd /app/BAAH
# BlockHaity：如果要做Docker内部更新，就把git pull删掉，让用户选择更新
if [ -f ".enable_auto_update" ]; then
    git pull --rebase
    python3 requireforyou.py --core
    uv pip install -r requireforyou.txt --system
fi

python3 -m backend --host "${HOST:-0.0.0.0}" --port "${PORT:-8000}"
