import app from "./app.ts";
import { connectToMongoDB } from "./config/db.ts";




app.listen(5001 , () => {
    connectToMongoDB();
});