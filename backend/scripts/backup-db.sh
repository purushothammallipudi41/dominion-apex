#!/bin/bash

# Configuration
BACKUP_DIR="./backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
DB_NAME="rts_town_builder"
CONTAINER_NAME="dominion_apex_db"

mkdir -p $BACKUP_DIR

echo "[Backup] Starting MongoDB dump for $DB_NAME..."

# Execute dump (assumes running inside docker or accessible via host)
if command -v docker &> /dev/null && [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
    docker exec $CONTAINER_NAME mongodump --db $DB_NAME --out /data/db/dump_$TIMESTAMP
    docker cp $CONTAINER_NAME:/data/db/dump_$TIMESTAMP $BACKUP_DIR/
    docker exec $CONTAINER_NAME rm -rf /data/db/dump_$TIMESTAMP
else
    mongodump --db $DB_NAME --out $BACKUP_DIR/dump_$TIMESTAMP
fi

# Compress
tar -czf $BACKUP_DIR/backup_$TIMESTAMP.tar.gz -C $BACKUP_DIR dump_$TIMESTAMP
rm -rf $BACKUP_DIR/dump_$TIMESTAMP

# Retention Policy: Delete older than 14 days
find $BACKUP_DIR -name "backup_*.tar.gz" -type f -mtime +14 -delete

echo "[Backup] Completed: $BACKUP_DIR/backup_$TIMESTAMP.tar.gz"
