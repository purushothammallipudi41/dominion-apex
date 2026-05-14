// init-sharding.js
// Execute this on the mongos router after initializing replica sets

// 1. Add Shards to the Cluster
sh.addShard("shard1RS/shard1:27018");
sh.addShard("shard2RS/shard2:27018");

// 2. Enable Sharding for the primary game database
sh.enableSharding("dominion_apex");

// 3. Define the Shard Key Strategy (Hashed on userId for even distribution)
sh.shardCollection("dominion_apex.cities", { "userId": "hashed" });

print("Sharding configuration complete. Active Shards:");
printjson(sh.status());
创新
