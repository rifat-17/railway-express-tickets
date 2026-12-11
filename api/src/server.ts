import app from "./app.ts";
import { connectToMongoDB } from "./config/db.ts";
import { ensureIndexes } from "./config/indexes.ts";




app.listen(5001, async () => {
    await connectToMongoDB();

    try {
        await ensureIndexes();
    } catch (error) {
        console.error("Failed to create database indexes:", error);
    }
});