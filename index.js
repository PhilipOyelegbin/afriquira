import express from "express";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import router from "./src/router/route.js";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.engine("ejs", async (filePath, options, callback) => {
  try {
    const content = await fs.readFile(filePath, "utf8");
    callback(null, content);
  } catch (error) {
    callback(error);
  }
});
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "public"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(router);

app.listen(process.env.PORT || 3001, () => {
  console.log(`Server is running on port ${process.env.PORT || 3001}`);
});
