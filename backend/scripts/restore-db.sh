#!/bin/bash

# Configuration
BACKUP_FILE=$1
DB_NAME="rts_town_builder"
CONTAINER_NAME="dominion_apex_db"

if [ -z "$BACKUP_FILE" ]; then
    echo "Usage: ./restore-db.sh <backup_file.tar.gz>"
    exit 1
fi

echo "[Restore] Extracting $BACKUP_FILE..."
mkdir -p ./temp_restore
tar -xzf $BACKUP_FILE -C ./temp_restore

# Identify dump folder
DUMP_FOLDER=$(ls ./temp_restore | grep dump_)

echo "[Restore] Restoring $DB_NAME from $DUMP_FOLDER..."

if command -v docker &> /dev/null && [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
    docker cp ./temp_restore/$DUMP_FOLDER $CONTAINER_NAME:/data/db/
    docker exec $CONTAINER_NAME mongorestore --drop --db $DB_NAME /data/db/$DUMP_FOLDER/$DB_NAME
    docker exec $CONTAINER_NAME rm -rf /data/db/$DUMP_FOLDER
else
    mongorestore --drop --db $DB_NAME ./temp_restore/$DUMP_FOLDER/$DB_NAME
fi

rm -rf ./temp_restore
echo "[Restore] Database $DB_NAME restored successfully."
